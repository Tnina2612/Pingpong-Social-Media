import { Inject, Injectable, Logger } from "@nestjs/common";
import Redis from "ioredis";
import { withPostEngagement } from "../posts/post-engagement";
import { PrismaService } from "../prisma/prisma.service";
import { FeedStrategy } from "./enums/feed-strategy.enum";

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

  constructor(
    private readonly prisma: PrismaService,
    @Inject("REDIS") private redis: Redis,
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

  private async getRedisFeed(userId: string, page: number) {
    const take = 30; // Fetch slightly more candidates than we need
    const start = (page - 1) * take;
    const stop = start + take - 1;

    const feedKey = `feed:${userId}:${this.FEED_CACHE_VERSION}`;
    let postIds = await this.redis.zrevrange(feedKey, start, stop);

    // Cache Miss Handler
    if (postIds.length === 0 && page === 1) {
      console.log(`[Feed Cache] Cache miss for user ${userId}, rebuilding...`);
      await this.buildFeedOnTheFly(userId);
      postIds = await this.redis.zrevrange(feedKey, start, stop);
    }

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

  private async getVectorRecommendations(userId: string, page = 1) {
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
      return this.getCategoryBasedRecommendations(userId, page);
    }

    // 2. Query mathematical similarity with pagination
    // Fetch 50 items per page for diverse pagination across all pages
    const pageSize = 50;
    const offset = (page - 1) * pageSize;
    const startTime = Date.now();
    const recommendations = await this.prisma.$queryRaw<{ id: string; distance: number }[]>`
      SELECT id, "contentVector" <=> ${vectorStr}::vector AS distance
      FROM "Post"
      WHERE "createdAt" > NOW() - INTERVAL '600 days'
      AND "authorId" != ${userId}::text
      AND status = 'PUBLISHED'
      AND "contentVector" IS NOT NULL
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
      return this.getCategoryBasedRecommendations(userId, page);
    }

    // Create a map for quick confidence lookup
    // pgvector cosine distance ranges from 0 to 2, so we convert to similarity
    // and clamp to [0, 1]: similarity = 1 - distance, clamped to 0-1
    const confidenceMap = new Map(
      recommendations.map((r) => [r.id, Math.max(0, Math.min(1, 1 - r.distance))]),
    );

    const posts = await this.hydratePosts(postIds, userId);
    console.log(
      `[AI Recommendations] Retrieved ${posts.length} posts for user ${userId} (query: ${queryTime}ms)`,
    );

    // Re-order to match pgvector similarity order
    const postById = new Map(posts.map((post) => [post.id, post] as const));
    const sortedPosts = postIds
      .map((id) => postById.get(id))
      .filter((post): post is (typeof posts)[number] => post !== undefined)
      .map((post) => ({
        ...post,
        _source: "AI_VECTOR",
        _confidence: confidenceMap.get(post.id) || 0,
      }));

    if (sortedPosts.length >= pageSize) return sortedPosts;

    // A partially backfilled vector index should not disable useful interest-based
    // recommendations. Fill the remaining recommendation candidates from categories.
    const categoryPosts = await this.getCategoryBasedRecommendations(userId, page);
    const vectorPostIds = new Set(sortedPosts.map((post) => post.id));
    return [...sortedPosts, ...categoryPosts.filter((post) => !vectorPostIds.has(post.id))].slice(
      0,
      pageSize,
    );
  }

  /**
   * Category-based recommendations for users without contentVector or when vector matching returns no results.
   * Matches post categories with user's selected categories from onboarding.
   */
  private async getCategoryBasedRecommendations(userId: string, page = 1) {
    // 1. Get user's selected categories
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { selectedCategories: true },
    });

    if (!user?.selectedCategories || user.selectedCategories.length === 0) {
      this.logger.log(`[Category Recommendations] User ${userId} has no selected categories`);
      return [];
    }

    // 2. Find recent posts that match user's selected categories with pagination
    const pageSize = 50;
    const skip = (page - 1) * pageSize;
    const startTime = Date.now();
    const categoryPosts = await this.prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        authorId: { not: userId },
        createdAt: { gte: new Date(Date.now() - this.RECENT * 24 * 60 * 60 * 1000) },
        categories: {
          some: {
            // Topics are stored as the user submitted them; match regardless of case.
            name: { in: user.selectedCategories, mode: "insensitive" },
          },
        },
      },
      include: this.getPostIncludeStructure(),
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    });
    const matchingPosts = await withPostEngagement(this.prisma, categoryPosts, userId);

    const queryTime = Date.now() - startTime;

    if (matchingPosts.length === 0) {
      this.logger.log(
        `[Category Recommendations] No posts found matching categories for user ${userId}`,
      );
      return [];
    }

    console.log(
      `[Category Recommendations] Retrieved ${matchingPosts.length} posts for user ${userId} (query: ${queryTime}ms)`,
    );

    // 3. Calculate confidence based on category overlap
    return matchingPosts.map((post) => {
      // Count how many of the user's selected categories overlap with post categories
      const postCategoryNames = new Set(post.categories.map((c) => c.name.toLowerCase()));
      const categoryMatches = user.selectedCategories.filter((cat) =>
        postCategoryNames.has(cat.toLowerCase()),
      ).length;

      // Confidence = (matching category count) / (max selected categories)
      // Normalized to 0-1 range
      const confidence = categoryMatches / Math.max(user.selectedCategories.length, 1);

      return {
        ...post,
        _source: "CATEGORY_MATCH",
        _confidence: confidence,
      };
    });
  }

  /**
   * Cold-start backfill: recent published posts from anyone. Used only when the
   * personalized sources cannot fill a page (e.g. a new user with no friends whose
   * interest vector is still being computed), so the feed is never left empty.
   */
  private async getDiscoveryPosts(userId: string, page = 1) {
    const pageSize = 30;
    const posts = await this.prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        authorId: { not: userId },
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

  private async getCommunityTrending(userId: string, page = 1) {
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
    // 1. Deduplication Map
    // If a post is in multiple sources, keep the higher priority tag
    const uniqueMap = new Map();
    const sourcePriority = {
      FRIEND: 3,
      AI_VECTOR: 2,
      CATEGORY_MATCH: 1.5,
      COMMUNITY: 1,
      DISCOVER: 0.5,
    };

    for (const post of candidates) {
      if (!uniqueMap.has(post.id)) {
        uniqueMap.set(post.id, post);
      } else {
        const existing = uniqueMap.get(post.id);
        if (sourcePriority[post._source] > sourcePriority[existing._source]) {
          uniqueMap.set(post.id, post);
        }
      }
    }

    const deduplicated = Array.from(uniqueMap.values());

    // 2. Apply Scoring Algorithm
    const scored = deduplicated.map((post) => {
      let score = 0;
      const source = post._source || "UNKNOWN";
      const confidence = post._confidence || 0;

      // Base Source Weight
      if (source === "FRIEND") score += 20;
      if (source === "AI_VECTOR") score += 15;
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
      score += Math.max(0, 50 - ageInHours * 2);

      if (updatedAt - createdAt > 60_000 && ageInHours < 24) score += 8;

      // Engagement Weight
      const likes = post._count?.likes || 0;
      const comments = post._count?.comments || 0;
      score += likes * 5 + comments * 10;

      // Media Weight (Visual posts hold attention longer)
      if (post.attachments?.length > 0) score += 10;

      // AI Confidence Boost (for vector and category-based recommendations)
      if ((source === "AI_VECTOR" || source === "CATEGORY_MATCH") && confidence > 0) {
        score += confidence * 5; // Boost by up to +5 pts based on similarity/overlap
      }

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

    // 4. Clean up temporary scoring attributes
    return sorted.map(({ _finalScore, ...cleanPost }) => cleanPost);
  }

  private buildDiversifiedPage(
    candidates: any[],
    quotas: { recommendations: number; friends: number; community: number },
    rankingSeed = "default",
  ) {
    const ranked = this.scoreAndSort(candidates, rankingSeed);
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
    const page = this.scoreAndSort(Array.from(selected.values()), rankingSeed);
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

    // 1. Fetch Candidates (Simultaneous execution for performance)
    const [friendPosts, aiRecommendedPosts, communityPosts] = await Promise.all([
      this.getRedisFeed(userId, page),
      this.getVectorRecommendations(userId, page),
      this.getCommunityTrending(userId, page),
    ]);

    // 2. The Mixer. Reserve space for recommendations so social posts cannot
    // completely crowd personalized results out of the first page.
    const allCandidates = [...friendPosts, ...aiRecommendedPosts, ...communityPosts];

    if (!normalizedSessionId) {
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
    const availableCandidates = allCandidates.filter(
      (post) => !history.sessionPostIds.has(post.id),
    );
    if (new Set(availableCandidates.map((post) => post.id)).size < this.FEED_PAGE_SIZE) {
      const discoveryPosts = await this.getDiscoveryPosts(userId, page);
      availableCandidates.push(
        ...discoveryPosts.filter((post) => !history.sessionPostIds.has(post.id)),
      );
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
