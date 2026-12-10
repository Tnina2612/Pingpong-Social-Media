import { Inject, Injectable, Logger } from "@nestjs/common";
import Redis from "ioredis";
import { withPostEngagement } from "../posts/post-engagement";
import { PrismaService } from "../prisma/prisma.service";
import { InteractionType } from "./dto/track-interaction.dto";
import { FeedStrategy } from "./enums/feed-strategy.enum";
import { INTERACTION_WEIGHTS } from "./interaction-weights";
import { TasksService } from "./tasks.service";

@Injectable()
export class FeedService {
  private readonly FEED_PAGE_SIZE = 20;
  private readonly logger = new Logger(FeedService.name);
  private readonly FEED_CACHE_VERSION = "v1";
  private readonly FEED_CACHE_TTL = 60 * 60 * 24 * 7; // 7 days
  private readonly FEED_SESSION_TTL = 60 * 60 * 2; // Keep pagination stable for two hours
  private readonly FEED_EXPOSURE_TTL = 60 * 60 * 24 * 7;
  private readonly FEED_EXPOSURE_WINDOW = 60 * 60 * 6; // Prefer unseen posts for six hours
  private readonly FEED_EXPOSURE_LIMIT = 2000;
  private readonly RECENT = 600;
  // Cosine similarity a post needs before it counts as an interest match, and the similarity
  // treated as a full match. Measured against interest vectors built from topic centroids:
  // posts outside the user's topics have a median similarity of 0.16-0.26 and rarely pass
  // 0.35, while posts in the chosen topics have a median of about 0.42 (three topics) to 0.6
  // (one topic). Below the floor, tagging posts AI_VECTOR outranked the real topic matches.
  private readonly MIN_VECTOR_SIMILARITY = 0.3;
  private readonly FULL_VECTOR_SIMILARITY = 0.6;
  // Candidates each recommendation source contributes to a page.
  private readonly RECOMMENDATION_POOL_SIZE = 50;
  // A post in one of the user's topics, and one in two or more of them, on a 0-1 scale.
  private readonly SINGLE_TOPIC_RELEVANCE = 0.8;
  private readonly MULTI_TOPIC_RELEVANCE = 1;
  // Ranking weights. Relevance (0-1) is worth up to RELEVANCE_WEIGHT points, comparable to a
  // fresh post's FRESHNESS_WEIGHT, so a post in the user's topics from two days ago still
  // ranks level with a brand-new one that barely matches. Freshness halves every
  // FRESHNESS_HALF_LIFE_HOURS instead of reaching zero after a day, which left everything
  // older ordered only by jitter.
  private readonly RELEVANCE_WEIGHT = 25;
  private readonly FRESHNESS_WEIGHT = 30;
  private readonly FRESHNESS_HALF_LIFE_HOURS = 36;
  // Each post by the same author among the last REPEAT_AUTHOR_WINDOW picks lowers a post's
  // place by this much, so one prolific author is spread out instead of filling the top.
  private readonly REPEAT_AUTHOR_PENALTY = 8;
  private readonly REPEAT_AUTHOR_WINDOW = 5;
  // Topics learned from likes and comments. Each interaction adds its weight (a like is 1)
  // to the post's categories, halving every TOPIC_AFFINITY_HALF_LIFE_DAYS; a topic the user
  // did not pick joins their recommendations at MIN_TOPIC_AFFINITY, with half a picked
  // topic's share of candidates and a lower relevance than the topics they chose.
  private readonly TOPIC_AFFINITY_HALF_LIFE_DAYS = 14;
  private readonly TOPIC_AFFINITY_TTL = 60 * 60 * 24 * 60;
  private readonly MIN_TOPIC_AFFINITY = 3;
  private readonly MAX_LEARNED_TOPICS = 3;
  private readonly LEARNED_TOPIC_RELEVANCE = 0.6;

  constructor(
    private readonly prisma: PrismaService,
    @Inject("REDIS") private redis: Redis,
    private readonly tasks: TasksService,
  ) {}

  /**
   * Invalidate a user's feed cache when posts are edited or deleted.
   * This forces a rebuild on next access.
   */
  async invalidateUserFeedCache(userId: string): Promise<void> {
    const feedKey = `feed:${userId}:${this.FEED_CACHE_VERSION}`;
    await this.redis.del(feedKey);
    console.log(`[Cache] Invalidated feed cache for user ${userId}`);
  }

  /**
   * Invalidate feed cache for all friends when a post is deleted/edited.
   */
  async invalidateFriendsCache(userId: string): Promise<void> {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: "ACCEPTED",
        OR: [{ requesterId: userId }, { receiverId: userId }],
      },
    });

    const friendIds = friendships.map((f) =>
      f.receiverId === userId ? f.requesterId : f.receiverId,
    );
    friendIds.push(userId);

    const pipeline = this.redis.pipeline();
    for (const friendId of friendIds) {
      const feedKey = `feed:${friendId}:${this.FEED_CACHE_VERSION}`;
      pipeline.del(feedKey);
    }
    await pipeline.exec();
    console.log(`[Cache] Invalidated feed cache for ${friendIds.length} users`);
  }

  /**
   * Learns from a user's engagement with someone else's post: queues the interest vector
   * update for the ML worker and strengthens the post's topics for this user.
   */
  async recordInteraction(userId: string, postId: string, type: InteractionType) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true, categories: { select: { name: true } } },
    });
    // Engaging with your own posts says nothing new about your interests.
    if (!post || post.authorId === userId) return;

    const weight = INTERACTION_WEIGHTS[type];
    await this.tasks.enqueueVectorUpdate(userId, postId, weight);

    try {
      await this.addTopicAffinity(
        userId,
        post.categories.map((category) => category.name),
        weight,
      );
    } catch (error) {
      this.logger.warn(`Failed to update topic affinity for user ${userId}: ${error}`);
    }
  }

  private topicAffinityKey(userId: string) {
    return `feed:topic-affinity:${userId}:${this.FEED_CACHE_VERSION}`;
  }

  /** Affinity per topic, decayed to now. Stored as {score, at} so decay needs no cron job. */
  private async readTopicAffinity(userId: string, now = Date.now()) {
    const stored = await this.redis.hgetall(this.topicAffinityKey(userId));
    const halfLifeMs = this.TOPIC_AFFINITY_HALF_LIFE_DAYS * 24 * 60 * 60 * 1000;
    const affinity = new Map<string, number>();

    for (const [topic, value] of Object.entries(stored ?? {})) {
      try {
        const { score, at } = JSON.parse(value) as { score: number; at: number };
        if (Number.isFinite(score) && Number.isFinite(at)) {
          affinity.set(topic, score * 0.5 ** (Math.max(0, now - at) / halfLifeMs));
        }
      } catch {
        // Ignore a malformed entry; the next interaction with the topic rewrites it.
      }
    }

    return affinity;
  }

  private async addTopicAffinity(userId: string, topics: string[], weight: number) {
    if (topics.length === 0) return;

    const now = Date.now();
    const affinity = await this.readTopicAffinity(userId, now);
    const key = this.topicAffinityKey(userId);
    const pipeline = this.redis.pipeline();

    for (const topic of new Set(topics.map((name) => name.toLowerCase()))) {
      const score = (affinity.get(topic) ?? 0) + weight;
      pipeline.hset(key, topic, JSON.stringify({ score, at: now }));
    }
    pipeline.expire(key, this.TOPIC_AFFINITY_TTL);
    await pipeline.exec();
  }

  /** Topics the user engages with often but did not pick, strongest first. */
  private async getLearnedTopics(userId: string, pickedTopicKeys: Set<string>) {
    const affinity = await this.readTopicAffinity(userId);

    return [...affinity.entries()]
      .filter(([topic, score]) => score >= this.MIN_TOPIC_AFFINITY && !pickedTopicKeys.has(topic))
      .sort((a, b) => b[1] - a[1])
      .slice(0, this.MAX_LEARNED_TOPICS)
      .map(([topic]) => topic);
  }

  // Centralized hydration to ensure identical data structures. Engagement counts and the
  // viewer's like state are loaded for these posts only (see withPostEngagement).
  private async hydratePosts(postIds: string[], viewerId: string) {
    const posts = await this.prisma.post.findMany({
      where: { id: { in: postIds }, status: "PUBLISHED" },
      include: this.getPostIncludeStructure(),
    });
    return withPostEngagement(this.prisma, posts, viewerId);
  }

  private getPostIncludeStructure() {
    return {
      author: { select: { id: true, username: true, avatar: true } },
      attachments: true,
      categories: { select: { id: true, name: true } },
    };
  }

  // PUSH MODEL
  async pushPostToFriends(authorId: string, postId: string, timestamp: number) {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: "ACCEPTED",
        OR: [{ requesterId: authorId }, { receiverId: authorId }],
      },
    });

    const friendIds = friendships.map((f) =>
      f.receiverId === authorId ? f.requesterId : f.receiverId,
    );

    friendIds.push(authorId);

    // Push to Redis using a Pipeline for high performance
    const pipeline = this.redis.pipeline();

    for (const friendId of friendIds) {
      const feedKey = `feed:${friendId}:${this.FEED_CACHE_VERSION}`;

      // Add post to the sorted set
      pipeline.zadd(feedKey, timestamp, postId);

      // Optimization: Cap the feed at 500 posts to save memory
      pipeline.zremrangebyrank(feedKey, 0, -501);

      // Ensure the feed key expires after 7 days, matching the pull model
      pipeline.expire(feedKey, this.FEED_CACHE_TTL);
    }

    await pipeline.exec();
    console.log(
      `[Feed Push] User ${authorId} post ${postId} pushed to ${friendIds.length} friends`,
    );
  }

  // PULL MODEL (Fallback)
  async buildFeedOnTheFly(userId: string) {
    console.log(`[Feed Pull] Building feed on-the-fly for user ${userId}`);

    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: "ACCEPTED",
        OR: [{ requesterId: userId }, { receiverId: userId }],
      },
    });

    const friendIds = friendships.map((f) =>
      f.receiverId === userId ? f.requesterId : f.receiverId,
    );

    friendIds.push(userId);

    const recentPosts = await this.prisma.post.findMany({
      where: { authorId: { in: friendIds }, status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, createdAt: true },
    });

    // Cache them in Redis for future reads
    const feedKey = `feed:${userId}:${this.FEED_CACHE_VERSION}`;
    const pipeline = this.redis.pipeline();

    for (const post of recentPosts) {
      pipeline.zadd(feedKey, post.createdAt.getTime(), post.id);
    }

    // Set an expiration so inactive users' feeds eventually clear out of RAM (e.g., 7 days)
    pipeline.expire(feedKey, this.FEED_CACHE_TTL);
    await pipeline.exec();

    console.log(`[Feed Pull] Built feed for user ${userId} with ${recentPosts.length} posts`);
  }

  // SOURCE GENERATORS

  private async getRedisFeed(userId: string, page: number, excludeIds: string[] = []) {
    const take = 30; // Fetch slightly more candidates than we need
    const excluded = new Set(excludeIds);
    const start = (page - 1) * take;
    // Read past the excluded posts so they do not shrink the candidate list.
    const stop = start + take + excluded.size - 1;

    const feedKey = `feed:${userId}:${this.FEED_CACHE_VERSION}`;
    let postIds = await this.redis.zrevrange(feedKey, start, stop);

    // Cache Miss Handler. Only at the start of a feed: later session pages exclude what was
    // shown, and an empty feed (no friends) would otherwise be rebuilt on every page.
    if (postIds.length === 0 && page === 1 && excluded.size === 0) {
      console.log(`[Feed Cache] Cache miss for user ${userId}, rebuilding...`);
      await this.buildFeedOnTheFly(userId);
      postIds = await this.redis.zrevrange(feedKey, start, stop);
    }

    postIds = postIds.filter((id) => !excluded.has(id)).slice(0, take);
    if (postIds.length === 0) return [];

    const posts = await this.hydratePosts(postIds, userId);

    // Re-order to match Redis chronological sorting and tag source with confidence
    const postById = new Map(posts.map((post) => [post.id, post] as const));
    const sortedPosts = postIds
      .map((id) => postById.get(id))
      .filter((post): post is (typeof posts)[number] => post !== undefined)
      .map((post) => ({
        ...post,
        _source: "FRIEND",
        _confidence: 1.0, // Friend posts are direct social connections
      }));

    return sortedPosts;
  }

  private async getVectorRecommendations(userId: string, page = 1, excludeIds: string[] = []) {
    // 1. Get the user's vector as a string format for pgvector processing
    const userResult = await this.prisma.$queryRaw<[{ interestVector: string }]>`
      SELECT "interestVector"::text FROM "User" WHERE id = ${userId}::text
    `;

    const vectorStr = userResult[0]?.interestVector;

    // If user has no vector yet, fallback to category-based recommendations
    if (!vectorStr) {
      this.logger.log(
        `[AI Recommendations] No interest vector for user ${userId}, falling back to category matching`,
      );
      return this.getCategoryBasedRecommendations(userId, page, excludeIds);
    }

    // 2. Query mathematical similarity with pagination
    const pageSize = this.RECOMMENDATION_POOL_SIZE;
    const offset = (page - 1) * pageSize;
    const startTime = Date.now();
    const recommendations = await this.prisma.$queryRaw<{ id: string; distance: number }[]>`
      SELECT id, "contentVector" <=> ${vectorStr}::vector AS distance
      FROM "Post"
      WHERE "createdAt" > NOW() - INTERVAL '600 days'
      AND "authorId" != ${userId}::text
      AND status = 'PUBLISHED'
      AND "contentVector" IS NOT NULL
      AND "contentVector" <=> ${vectorStr}::vector <= ${1 - this.MIN_VECTOR_SIMILARITY}
      AND NOT (id = ANY(${excludeIds}::text[]))
      -- Posts the user already liked are not recommended again.
      AND NOT EXISTS (
        SELECT 1 FROM "Like" l WHERE l."postId" = "Post".id AND l."userId" = ${userId}::text
      )
      ORDER BY distance ASC
      OFFSET ${offset}
      LIMIT ${pageSize};
    `;

    const queryTime = Date.now() - startTime;

    const postIds = recommendations.map((r) => r.id);

    // If no vector-based results, fallback to category matching
    if (postIds.length === 0) {
      this.logger.log(
        `[AI Recommendations] No vector-based posts found for user ${userId} page ${page}, falling back to category matching`,
      );
      return this.getCategoryBasedRecommendations(userId, page, excludeIds);
    }

    // pgvector cosine distance ranges from 0 to 2, so similarity = 1 - distance
    const similarityById = new Map(recommendations.map((r) => [r.id, 1 - r.distance]));

    const [posts, categoryPosts] = await Promise.all([
      this.hydratePosts(postIds, userId),
      // Topic matches are always part of the pool. The vector covers learned and uncategorized
      // interests, but its top results alone used to fill every slot and hide the topics the
      // user picked whenever enough posts cleared the similarity floor.
      this.getCategoryBasedRecommendations(userId, page, excludeIds),
    ]);
    console.log(
      `[AI Recommendations] Retrieved ${posts.length} posts for user ${userId} (query: ${queryTime}ms)`,
    );

    // Re-order to match pgvector similarity order
    const postById = new Map(posts.map((post) => [post.id, post] as const));
    const vectorPosts = postIds
      .map((id) => postById.get(id))
      .filter((post): post is (typeof posts)[number] => post !== undefined)
      .map((post) => {
        const similarity = similarityById.get(post.id) ?? 0;
        return {
          ...post,
          _source: "AI_VECTOR",
          _confidence: Math.max(0, Math.min(1, similarity)),
          _relevance: this.vectorRelevance(similarity),
        };
      });

    // A post found by both keeps its topic label and the stronger of the two signals.
    const vectorById = new Map(vectorPosts.map((post) => [post.id, post] as const));
    const topicMatches = categoryPosts.map((post) => {
      const vectorMatch = vectorById.get(post.id);
      if (!vectorMatch) return post;
      vectorById.delete(post.id);
      return { ...post, _relevance: Math.max(post._relevance, vectorMatch._relevance) };
    });

    return [...topicMatches, ...vectorById.values()];
  }

  /** Maps cosine similarity onto 0-1 between the similarity floor and a full match. */
  private vectorRelevance(similarity: number) {
    const span = this.FULL_VECTOR_SIMILARITY - this.MIN_VECTOR_SIMILARITY;
    return Math.max(0, Math.min(1, (similarity - this.MIN_VECTOR_SIMILARITY) / span));
  }

  /**
   * Category-based recommendations: recent posts in the categories the user picked during
   * onboarding, plus topics learned from their likes and comments. The pool is split across
   * those topics (a learned topic gets half a picked topic's share), so one busy topic cannot
   * crowd the others out, and interleaved so every topic is represented near the top.
   */
  private async getCategoryBasedRecommendations(
    userId: string,
    page = 1,
    excludeIds: string[] = [],
  ) {
    // 1. Get user's selected categories
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { selectedCategories: true },
    });

    // Topics are stored as the user submitted them; match regardless of case.
    const topics: string[] = [];
    const topicKeys = new Set<string>();
    for (const rawTopic of user?.selectedCategories ?? []) {
      const topic = rawTopic.trim();
      if (topic && !topicKeys.has(topic.toLowerCase())) {
        topicKeys.add(topic.toLowerCase());
        topics.push(topic);
      }
    }

    const learnedTopics = await this.getLearnedTopics(userId, topicKeys);

    if (topics.length === 0 && learnedTopics.length === 0) {
      this.logger.log(`[Category Recommendations] User ${userId} has no selected categories`);
      return [];
    }

    // 2. The newest posts in each topic, a share of the pool per topic
    const shareUnit = this.RECOMMENDATION_POOL_SIZE / (2 * topics.length + learnedTopics.length);
    const searches = [
      ...topics.map((topic) => ({ topic, take: Math.ceil(2 * shareUnit) })),
      ...learnedTopics.map((topic) => ({ topic, take: Math.ceil(shareUnit) })),
    ];
    const startTime = Date.now();
    const idsByTopic = await Promise.all(
      searches.map(({ topic, take }) =>
        this.prisma.post.findMany({
          where: {
            status: "PUBLISHED",
            authorId: { not: userId },
            id: { notIn: excludeIds },
            // Posts the user already liked are not recommended again.
            likes: { none: { userId } },
            createdAt: { gte: new Date(Date.now() - this.RECENT * 24 * 60 * 60 * 1000) },
            categories: { some: { name: { equals: topic, mode: "insensitive" } } },
          },
          select: { id: true },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * take,
          take,
        }),
      ),
    );

    // Round-robin across topics; a post in several topics appears once, at its first turn.
    const orderedIds: string[] = [];
    const seen = new Set<string>();
    const longestTake = Math.max(...searches.map(({ take }) => take));
    for (let rank = 0; rank < longestTake; rank += 1) {
      for (const topicPosts of idsByTopic) {
        const id = topicPosts[rank]?.id;
        if (id && !seen.has(id)) {
          seen.add(id);
          orderedIds.push(id);
        }
      }
    }

    if (orderedIds.length === 0) {
      this.logger.log(
        `[Category Recommendations] No posts found matching categories for user ${userId}`,
      );
      return [];
    }

    const categoryPosts = await this.prisma.post.findMany({
      where: { id: { in: orderedIds }, status: "PUBLISHED" },
      include: this.getPostIncludeStructure(),
    });
    const hydrated = await withPostEngagement(this.prisma, categoryPosts, userId);
    const postById = new Map(hydrated.map((post) => [post.id, post] as const));
    const matchingPosts = orderedIds
      .map((id) => postById.get(id))
      .filter((post): post is (typeof hydrated)[number] => post !== undefined);

    const queryTime = Date.now() - startTime;
    console.log(
      `[Category Recommendations] Retrieved ${matchingPosts.length} posts across ${topics.length} picked and ${learnedTopics.length} learned topics for user ${userId} (query: ${queryTime}ms)`,
    );

    // 3. Relevance: a post in two or more of the user's topics is a stronger match than one
    // in a single topic, and a picked topic counts more than a learned one. The share of
    // topics matched is not used, because it made every post look weak for users who picked
    // many topics.
    return matchingPosts.map((post) => {
      const matches = post.categories.filter((c) => topicKeys.has(c.name.toLowerCase())).length;
      const relevance =
        matches >= 2
          ? this.MULTI_TOPIC_RELEVANCE
          : matches === 1
            ? this.SINGLE_TOPIC_RELEVANCE
            : this.LEARNED_TOPIC_RELEVANCE;

      return {
        ...post,
        _source: "CATEGORY_MATCH",
        _confidence: relevance,
        _relevance: relevance,
      };
    });
  }

  /**
   * Cold-start backfill: recent published posts from anyone. Used only when the
   * personalized sources cannot fill a page (e.g. a new user with no friends whose
   * interest vector is still being computed), so the feed is never left empty.
   */
  private async getDiscoveryPosts(userId: string, page = 1, excludeIds: string[] = []) {
    const pageSize = 30;
    const posts = await this.prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        authorId: { not: userId },
        id: { notIn: excludeIds },
        likes: { none: { userId } },
        createdAt: { gte: new Date(Date.now() - this.RECENT * 24 * 60 * 60 * 1000) },
      },
      include: this.getPostIncludeStructure(),
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const hydrated = await withPostEngagement(this.prisma, posts, userId);
    return hydrated.map((post) => ({ ...post, _source: "DISCOVER", _confidence: 0 }));
  }

  private async getCommunityTrending(userId: string, page = 1, excludeIds: string[] = []) {
    // Fetch user's community cluster assignment
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { communityId: true },
    });

    if (!user?.communityId) return [];

    // Find the most liked recent posts within their Louvain cluster with pagination. Likes are
    // counted only for the cluster's posts from the last 48 hours; ordering by Prisma's relation
    // count instead aggregates the entire Like table on every request. Prisma stores DateTime
    // as UTC without a time zone, so the cutoff is computed in UTC too.
    const pageSize = 25;
    const offset = (page - 1) * pageSize;
    const ranked = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT p.id
      FROM "Post" p
      JOIN "User" author ON author.id = p."authorId"
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS "likeCount" FROM "Like" l WHERE l."postId" = p.id
      ) engagement ON true
      WHERE author."communityId" = ${user.communityId}
        AND p."authorId" <> ${userId}
        AND p.status = 'PUBLISHED'
        AND p."createdAt" >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '48 hours'
        AND NOT (p.id = ANY(${excludeIds}::text[]))
      ORDER BY engagement."likeCount" DESC, p."createdAt" DESC
      OFFSET ${offset}
      LIMIT ${pageSize};
    `;
    if (ranked.length === 0) return [];

    const posts = await this.hydratePosts(
      ranked.map((row) => row.id),
      userId,
    );
    const postById = new Map(posts.map((post) => [post.id, post] as const));
    const trending = ranked
      .map((row) => postById.get(row.id))
      .filter((post): post is (typeof posts)[number] => post !== undefined);

    return trending.map((post) => ({
      ...post,
      _source: "COMMUNITY",
      _confidence: 0.8, // Community posts are pre-filtered by Louvain clustering
    }));
  }

  // SCORING POSTS
  private getStableJitter(seed: string, postId: string): number {
    let hash = 2166136261;
    const value = `${seed}:${postId}`;

    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }

    // A small deterministic nudge changes ordering between sessions without
    // allowing low-quality content to overwhelm relevance.
    return ((hash >>> 0) / 0xffffffff - 0.5) * 12;
  }

  private scoreAndSort(candidates: any[], rankingSeed = "default") {
    return this.stripScores(this.scorePosts(candidates, rankingSeed));
  }

  private scorePosts(candidates: any[], rankingSeed = "default") {
    // 1. Deduplication Map
    // If a post is in multiple sources, keep the higher priority tag, and the strongest
    // relevance any source found for it (e.g. a friend's post that is also a topic match).
    const uniqueMap = new Map();
    const sourcePriority = {
      FRIEND: 3,
      AI_VECTOR: 2,
      CATEGORY_MATCH: 1.5,
      COMMUNITY: 1,
      DISCOVER: 0.5,
    };

    for (const post of candidates) {
      const existing = uniqueMap.get(post.id);
      if (!existing) {
        uniqueMap.set(post.id, post);
        continue;
      }
      const preferred =
        sourcePriority[post._source] > sourcePriority[existing._source] ? post : existing;
      const relevance = Math.max(post._relevance ?? 0, existing._relevance ?? 0);
      uniqueMap.set(post.id, relevance > 0 ? { ...preferred, _relevance: relevance } : preferred);
    }

    const deduplicated = Array.from(uniqueMap.values());

    // 2. Apply Scoring Algorithm
    const scored = deduplicated.map((post) => {
      let score = 0;
      const source = post._source || "UNKNOWN";

      // Base Source Weight. Vector and topic matches share a base; how well a post matches
      // the user's interests is scored by relevance below, whichever source found it.
      if (source === "FRIEND") score += 20;
      if (source === "AI_VECTOR") score += 12;
      if (source === "CATEGORY_MATCH") score += 12;
      if (source === "COMMUNITY") score += 10;
      if (source === "DISCOVER") score += 5;

      // Rank newly published and meaningfully updated posts using their most
      // recent activity time. Prisma values may be Date objects or serialized
      // strings depending on the caller, so normalize both forms here.
      const createdAt = new Date(post.createdAt).getTime();
      const updatedAt = post.updatedAt ? new Date(post.updatedAt).getTime() : createdAt;
      const activityAt = Math.max(createdAt, updatedAt);
      const ageInHours = Math.max(0, (Date.now() - activityAt) / (1000 * 60 * 60));
      score += this.FRESHNESS_WEIGHT * 0.5 ** (ageInHours / this.FRESHNESS_HALF_LIFE_HOURS);

      if (updatedAt - createdAt > 60_000 && ageInHours < 24) score += 8;

      // Engagement Weight, with diminishing returns so one viral post cannot outweigh
      // relevance and freshness combined.
      const likes = post._count?.likes || 0;
      const comments = post._count?.comments || 0;
      score += 4 * Math.log2(1 + likes) + 6 * Math.log2(1 + comments);

      // Media Weight (Visual posts hold attention longer)
      if (post.attachments?.length > 0) score += 10;

      // Interest relevance (0-1) from topic and vector matching
      score += (post._relevance ?? 0) * this.RELEVANCE_WEIGHT;

      score += this.getStableJitter(rankingSeed, post.id);

      return {
        ...post,
        _finalScore: score,
      };
    });

    // 3. Sort descending by score, log top recommendations
    const sorted = scored.sort((a, b) => b._finalScore - a._finalScore);
    console.log(
      `[Feed Ranking] Top post: source=${sorted[0]?._source}, score=${sorted[0]?._finalScore}, confidence=${sorted[0]?._confidence?.toFixed(3)}`,
    );

    return sorted;
  }

  private stripScores(posts: any[]) {
    // Clean up temporary scoring attributes. _relevance stays so a page can be ranked again
    // (buildDiversifiedPage ranks its selection a second time); responses map fields
    // explicitly, so it never reaches clients.
    return posts.map(({ _finalScore, ...cleanPost }) => cleanPost);
  }

  /**
   * Greedy re-rank of scored posts: a post by an author who appears among the last few picks
   * loses REPEAT_AUTHOR_PENALTY per appearance, so one author's posts are spread down the
   * page rather than stacked at the top. Topic balance comes from candidate retrieval, so a
   * user with a single topic is not pushed toward posts outside it.
   */
  private diversify(scored: any[]) {
    const pending = [...scored];
    const ranked: any[] = [];
    const authorOf = (post: any): string | undefined => post.author?.id ?? post.authorId;

    while (pending.length > 0) {
      const recentAuthors = ranked.slice(-this.REPEAT_AUTHOR_WINDOW).map(authorOf);
      let bestIndex = 0;
      let bestScore = Number.NEGATIVE_INFINITY;

      for (let index = 0; index < pending.length; index += 1) {
        const post = pending[index];
        const author = authorOf(post);
        const repeats = author ? recentAuthors.filter((recent) => recent === author).length : 0;
        const adjusted = post._finalScore - repeats * this.REPEAT_AUTHOR_PENALTY;

        if (adjusted > bestScore) {
          bestScore = adjusted;
          bestIndex = index;
        }
      }

      ranked.push(...pending.splice(bestIndex, 1));
    }

    return ranked;
  }

  private rankForPage(candidates: any[], rankingSeed = "default") {
    return this.stripScores(this.diversify(this.scorePosts(candidates, rankingSeed)));
  }

  private buildDiversifiedPage(
    candidates: any[],
    quotas: { recommendations: number; friends: number; community: number },
    rankingSeed = "default",
  ) {
    const ranked = this.rankForPage(candidates, rankingSeed);
    const selected = new Map<string, any>();

    const take = (predicate: (post: any) => boolean, count: number) => {
      for (const post of ranked) {
        if (selected.size >= this.FEED_PAGE_SIZE || count <= 0) break;
        if (!selected.has(post.id) && predicate(post)) {
          selected.set(post.id, post);
          count -= 1;
        }
      }
    };

    take(
      (post) => post._source === "AI_VECTOR" || post._source === "CATEGORY_MATCH",
      quotas.recommendations,
    );
    take((post) => post._source === "FRIEND", quotas.friends);
    take((post) => post._source === "COMMUNITY", quotas.community);
    take(() => true, this.FEED_PAGE_SIZE - selected.size);

    // Backfilled discovery posts always follow personalized content, so a fresh but
    // unrelated post cannot outrank posts that match the user's friends or topics.
    const page = this.rankForPage(Array.from(selected.values()), rankingSeed);
    return [
      ...page.filter((post) => post._source !== "DISCOVER"),
      ...page.filter((post) => post._source === "DISCOVER"),
    ].slice(0, this.FEED_PAGE_SIZE);
  }

  private normalizeSessionId(sessionId?: string): string | undefined {
    const normalized = sessionId?.trim();
    if (!normalized || !/^[a-zA-Z0-9_-]{8,128}$/.test(normalized)) return undefined;
    return normalized;
  }

  private async getFeedHistory(userId: string, sessionId: string) {
    const sessionKey = `feed:session:${userId}:${sessionId}`;
    const exposureKey = `feed:exposed:${userId}:${this.FEED_CACHE_VERSION}`;
    const exposureCutoff = Date.now() - this.FEED_EXPOSURE_WINDOW * 1000;

    const [sessionPostIds, recentlyExposedPostIds] = await Promise.all([
      this.redis.smembers(sessionKey),
      this.redis.zrangebyscore(exposureKey, exposureCutoff, "+inf"),
    ]);

    return {
      sessionKey,
      exposureKey,
      sessionPostIds: new Set(sessionPostIds),
      recentlyExposedPostIds: new Set(recentlyExposedPostIds),
    };
  }

  private async getCachedSessionPage(userId: string, sessionId: string, page: number) {
    const pageKey = `feed:session-page:${userId}:${sessionId}:${page}`;
    const cached = await this.redis.get(pageKey);
    if (!cached) return { pageKey, posts: null, entryIds: [] as string[] };
    let entryIds: string[] = [];

    try {
      const entries = JSON.parse(cached) as Array<{
        id: string;
        source?: string;
        confidence?: number;
      }>;
      entryIds = entries.map((entry) => entry.id);
      const hydratedPosts = await this.hydratePosts(entryIds, userId);
      if (hydratedPosts.length !== entries.length) return { pageKey, posts: null, entryIds };

      const postById = new Map(hydratedPosts.map((post) => [post.id, post] as const));
      const posts = entries.map((entry) => ({
        ...postById.get(entry.id),
        _source: entry.source,
        _confidence: entry.confidence,
      }));

      return { pageKey, posts, entryIds };
    } catch {
      await this.redis.del(pageKey);
      return { pageKey, posts: null, entryIds };
    }
  }

  private async trackFeedPage(
    sessionKey: string,
    exposureKey: string,
    pageKey: string,
    posts: any[],
  ): Promise<void> {
    if (posts.length === 0) return;

    const now = Date.now();
    const pipeline = this.redis.pipeline();
    pipeline.sadd(sessionKey, ...posts.map((post) => post.id));
    pipeline.expire(sessionKey, this.FEED_SESSION_TTL);
    pipeline.set(
      pageKey,
      JSON.stringify(
        posts.map((post) => ({
          id: post.id,
          source: post._source,
          confidence: post._confidence,
        })),
      ),
      "EX",
      this.FEED_SESSION_TTL,
    );

    for (const post of posts) pipeline.zadd(exposureKey, now, post.id);
    pipeline.zremrangebyscore(exposureKey, 0, now - this.FEED_EXPOSURE_TTL * 1000);
    pipeline.zremrangebyrank(exposureKey, 0, -this.FEED_EXPOSURE_LIMIT - 1);
    pipeline.expire(exposureKey, this.FEED_EXPOSURE_TTL);
    await pipeline.exec();
  }

  /**
   * FRIENDS_ONLY Strategy: Pure chronological feed without AI/community recommendations.
   * Baseline for A/B testing.
   */
  async generateFriendsOnlyFeed(userId: string, page = 1): Promise<any[]> {
    const friendPosts = await this.getRedisFeed(userId, page);
    this.logger.log(`[A/B Test] Friends-only feed: ${friendPosts.length} posts`);
    return friendPosts.slice(0, this.FEED_PAGE_SIZE);
  }

  /**
   * AI_FIRST Strategy: Prioritizes AI recommendations above friend posts.
   * Tests if personalization beats social discovery.
   */
  async generateAiFirstFeed(userId: string, page = 1): Promise<any[]> {
    const [friendPosts, aiRecommendedPosts] = await Promise.all([
      this.getRedisFeed(userId, page),
      this.getVectorRecommendations(userId, page),
    ]);

    // Prioritize AI: 60% AI, 40% friends
    const topAi = aiRecommendedPosts.slice(0, 12);
    const topFriends = friendPosts.slice(0, 8);

    const allCandidates = [...topAi, ...topFriends];
    const rankedFeed = this.scoreAndSort(allCandidates);

    this.logger.log(
      `[A/B Test] AI-first feed: ${topAi.length} AI + ${topFriends.length} friends = ${rankedFeed.length} total`,
    );

    return rankedFeed.slice(0, this.FEED_PAGE_SIZE);
  }

  /**
   * COMMUNITY_FIRST Strategy: Prioritizes community-trending posts.
   * Tests if group/community discovery increases engagement.
   */
  async generateCommunityFirstFeed(userId: string, page = 1): Promise<any[]> {
    const [friendPosts, aiRecommendedPosts, communityPosts] = await Promise.all([
      this.getRedisFeed(userId, page),
      this.getVectorRecommendations(userId, page),
      this.getCommunityTrending(userId, page),
    ]);

    // Prioritize community: 50% community, 30% friends, 20% AI
    const topCommunity = communityPosts.slice(0, 10);
    const topFriends = friendPosts.slice(0, 6);
    const topAi = aiRecommendedPosts.slice(0, 4);

    const allCandidates = [...topCommunity, ...topFriends, ...topAi];
    const rankedFeed = this.scoreAndSort(allCandidates);

    this.logger.log(
      `[A/B Test] Community-first feed: ${topCommunity.length} community + ${topFriends.length} friends + ${topAi.length} AI`,
    );

    return rankedFeed.slice(0, this.FEED_PAGE_SIZE);
  }

  // MIXER FEED
  async generateMixedFeed(userId: string, page = 1, sessionId?: string) {
    const normalizedSessionId = this.normalizeSessionId(sessionId);
    let sessionPageKey: string | undefined;
    let releasedPostIds: string[] = [];

    if (normalizedSessionId) {
      const cachedPage = await this.getCachedSessionPage(userId, normalizedSessionId, page);
      sessionPageKey = cachedPage.pageKey;
      // Only a full page is frozen for the session. An underfilled page (typically right
      // after onboarding, before the interest vector exists) is rebuilt on the next
      // request so new recommendations can appear instead of staying hidden for hours.
      if (cachedPage.posts && cachedPage.posts.length >= this.FEED_PAGE_SIZE) {
        return cachedPage.posts;
      }
      // The page is being rebuilt, so its previous posts may be shown on it again.
      releasedPostIds = cachedPage.entryIds;
    }

    if (!normalizedSessionId) {
      // 1. Fetch Candidates (Simultaneous execution for performance)
      const [friendPosts, aiRecommendedPosts, communityPosts] = await Promise.all([
        this.getRedisFeed(userId, page),
        this.getVectorRecommendations(userId, page),
        this.getCommunityTrending(userId, page),
      ]);

      // 2. The Mixer. Reserve space for recommendations so social posts cannot
      // completely crowd personalized results out of the first page.
      const allCandidates = [...friendPosts, ...aiRecommendedPosts, ...communityPosts];
      if (new Set(allCandidates.map((post) => post.id)).size < this.FEED_PAGE_SIZE) {
        allCandidates.push(...(await this.getDiscoveryPosts(userId, page)));
      }
      return this.buildDiversifiedPage(allCandidates, {
        recommendations: 8,
        friends: 8,
        community: 4,
      });
    }

    const history = await this.getFeedHistory(userId, normalizedSessionId);
    if (releasedPostIds.length > 0) {
      for (const id of releasedPostIds) history.sessionPostIds.delete(id);
      await this.redis.srem(history.sessionKey, ...releasedPostIds);
    }

    // Within a session every page reads each source from its best candidates, skipping the
    // posts earlier pages showed. Offsetting by page instead skipped every candidate a page
    // fetched but did not show, so most relevant posts were never reachable by scrolling.
    const shownIds = [...history.sessionPostIds];
    const [friendPosts, aiRecommendedPosts, communityPosts] = await Promise.all([
      this.getRedisFeed(userId, 1, shownIds),
      this.getVectorRecommendations(userId, 1, shownIds),
      this.getCommunityTrending(userId, 1, shownIds),
    ]);
    const availableCandidates = [...friendPosts, ...aiRecommendedPosts, ...communityPosts].filter(
      (post) => !history.sessionPostIds.has(post.id),
    );
    if (new Set(availableCandidates.map((post) => post.id)).size < this.FEED_PAGE_SIZE) {
      availableCandidates.push(...(await this.getDiscoveryPosts(userId, 1, shownIds)));
    }
    const freshCandidates = availableCandidates.filter(
      (post) => !history.recentlyExposedPostIds.has(post.id),
    );
    const rankingSeed = `${normalizedSessionId}:${page}`;

    // Prefer content the user has not recently seen. Only reuse relevant posts
    // when the candidate pool cannot fill the page.
    const feedPage = this.buildDiversifiedPage(
      freshCandidates,
      {
        recommendations: 8,
        friends: 8,
        community: 4,
      },
      rankingSeed,
    );

    if (feedPage.length < this.FEED_PAGE_SIZE) {
      const selectedIds = new Set(feedPage.map((post) => post.id));
      const fallbackPosts = this.scoreAndSort(
        availableCandidates.filter((post) => !selectedIds.has(post.id)),
        rankingSeed,
      ).slice(0, this.FEED_PAGE_SIZE - feedPage.length);
      feedPage.push(...fallbackPosts);
    }

    await this.trackFeedPage(
      history.sessionKey,
      history.exposureKey,
      sessionPageKey as string,
      feedPage,
    );

    return feedPage;
  }

  /**
   * Route to the appropriate feed strategy based on A/B test assignment.
   */
  async generateFeedByStrategy(
    strategy: FeedStrategy,
    userId: string,
    page: number,
  ): Promise<any[]> {
    switch (strategy) {
      case FeedStrategy.FRIENDS_ONLY:
        return this.generateFriendsOnlyFeed(userId, page);
      case FeedStrategy.AI_FIRST:
        return this.generateAiFirstFeed(userId, page);
      case FeedStrategy.COMMUNITY_FIRST:
        return this.generateCommunityFirstFeed(userId, page);
      case FeedStrategy.MIXED:
        return this.generateMixedFeed(userId, page);
      default:
        return this.generateMixedFeed(userId, page);
    }
  }
}
