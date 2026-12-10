import { InteractionType } from "./dto/track-interaction.dto";
import { FeedService } from "./feed.service";

const makePost = (id: string, source: string) => ({
  id,
  _source: source,
  _confidence: source === "AI_VECTOR" ? 0.9 : 1,
  createdAt: new Date("2026-10-06T12:00:00.000Z"),
  attachments: [],
  _count: { likes: 0, comments: 0 },
});

describe("FeedService pagination and mixing", () => {
  const prisma = {};
  const pipeline = {
    sadd: jest.fn(),
    expire: jest.fn(),
    zadd: jest.fn(),
    zremrangebyscore: jest.fn(),
    zremrangebyrank: jest.fn(),
    set: jest.fn(),
    hset: jest.fn(),
    exec: jest.fn(),
  };
  const redis = {
    get: jest.fn(),
    del: jest.fn(),
    srem: jest.fn(),
    smembers: jest.fn(),
    hgetall: jest.fn(),
    zrangebyscore: jest.fn(),
    pipeline: jest.fn(() => pipeline),
  };
  let service: FeedService;

  beforeEach(() => {
    jest.clearAllMocks();
    redis.get.mockResolvedValue(null);
    redis.smembers.mockResolvedValue([]);
    redis.hgetall.mockResolvedValue({});
    redis.zrangebyscore.mockResolvedValue([]);
    pipeline.exec.mockResolvedValue([]);
    service = new FeedService(prisma as never, redis as never);
    jest.spyOn(service as never, "getDiscoveryPosts" as never).mockResolvedValue([] as never);
  });

  it("keeps recommendations visible when friend candidates would otherwise fill the page", async () => {
    const friendPosts = Array.from({ length: 30 }, (_, index) =>
      makePost(`friend-${index}`, "FRIEND"),
    );
    const recommendations = [
      makePost("recommended-1", "AI_VECTOR"),
      makePost("recommended-2", "AI_VECTOR"),
    ];

    const friendFeed = jest
      .spyOn(service as never, "getRedisFeed" as never)
      .mockResolvedValue(friendPosts as never);
    const recommendationFeed = jest
      .spyOn(service as never, "getVectorRecommendations" as never)
      .mockResolvedValue(recommendations as never);
    jest.spyOn(service as never, "getCommunityTrending" as never).mockResolvedValue([] as never);

    const result = await service.generateMixedFeed("user-1", 2);

    expect(result).toHaveLength(20);
    expect(result.filter((post) => post._source === "AI_VECTOR")).toHaveLength(2);
    expect(friendFeed).toHaveBeenCalledWith("user-1", 2);
    expect(recommendationFeed).toHaveBeenCalledWith("user-1", 2);
  });

  it("does not apply the requested page offset twice in the AI-first strategy", async () => {
    jest
      .spyOn(service as never, "getRedisFeed" as never)
      .mockResolvedValue(
        Array.from({ length: 20 }, (_, index) => makePost(`friend-${index}`, "FRIEND")) as never,
      );
    jest
      .spyOn(service as never, "getVectorRecommendations" as never)
      .mockResolvedValue(
        Array.from({ length: 20 }, (_, index) =>
          makePost(`recommended-${index}`, "AI_VECTOR"),
        ) as never,
      );

    const result = await service.generateAiFirstFeed("user-1", 2);

    expect(result).toHaveLength(20);
  });

  it("excludes posts already shown in the session and prefers recently unseen content", async () => {
    const friendPosts = Array.from({ length: 25 }, (_, index) =>
      makePost(`friend-${index}`, "FRIEND"),
    );
    jest.spyOn(service as never, "getRedisFeed" as never).mockResolvedValue(friendPosts as never);
    jest
      .spyOn(service as never, "getVectorRecommendations" as never)
      .mockResolvedValue([] as never);
    jest.spyOn(service as never, "getCommunityTrending" as never).mockResolvedValue([] as never);
    redis.smembers.mockResolvedValue(["friend-0"]);
    redis.zrangebyscore.mockResolvedValue(["friend-1", "friend-2"]);

    const result = await service.generateMixedFeed("user-1", 1, "session-12345678");

    expect(result).toHaveLength(20);
    expect(result.map((post) => post.id)).not.toContain("friend-0");
    expect(result.map((post) => post.id)).not.toContain("friend-1");
    expect(result.map((post) => post.id)).not.toContain("friend-2");
    expect(pipeline.sadd).toHaveBeenCalledWith(
      "feed:session:user-1:session-12345678",
      ...result.map((post) => post.id),
    );
  });

  it("reuses a full session page ordering while hydrating current post data", async () => {
    const fillerIds = Array.from({ length: 18 }, (_, index) => `filler-${index}`);
    redis.get.mockResolvedValue(
      JSON.stringify([
        { id: "post-2", source: "AI_VECTOR", confidence: 0.8 },
        { id: "post-1", source: "FRIEND", confidence: 1 },
        ...fillerIds.map((id) => ({ id, source: "FRIEND", confidence: 1 })),
      ]),
    );
    jest
      .spyOn(service as never, "hydratePosts" as never)
      .mockResolvedValue([
        { ...makePost("post-1", "IGNORED"), content: "updated content" },
        { ...makePost("post-2", "IGNORED") },
        ...fillerIds.map((id) => makePost(id, "IGNORED")),
      ] as never);
    const friendFeed = jest.spyOn(service as never, "getRedisFeed" as never);

    const result = await service.generateMixedFeed("user-1", 1, "session-12345678");

    expect(result.map((post) => post.id).slice(0, 2)).toEqual(["post-2", "post-1"]);
    expect(result[1].content).toBe("updated content");
    expect(result[0]._source).toBe("AI_VECTOR");
    expect(friendFeed).not.toHaveBeenCalled();
  });

  it("rebuilds an underfilled session page so recommendations that arrive later appear", async () => {
    // Page 1 was cached with a single post before the user's interest vector existed.
    redis.get.mockResolvedValue(
      JSON.stringify([{ id: "early-post", source: "CATEGORY_MATCH", confidence: 0.3 }]),
    );
    redis.smembers.mockResolvedValue(["early-post"]);
    jest
      .spyOn(service as never, "hydratePosts" as never)
      .mockResolvedValue([makePost("early-post", "IGNORED")] as never);
    jest.spyOn(service as never, "getRedisFeed" as never).mockResolvedValue([] as never);
    jest
      .spyOn(service as never, "getVectorRecommendations" as never)
      .mockResolvedValue([
        makePost("early-post", "AI_VECTOR"),
        makePost("vector-1", "AI_VECTOR"),
        makePost("vector-2", "AI_VECTOR"),
      ] as never);
    jest.spyOn(service as never, "getCommunityTrending" as never).mockResolvedValue([] as never);

    const result = await service.generateMixedFeed("user-1", 1, "session-12345678");

    // The previously shown post is released, not excluded as "already seen".
    expect(redis.srem).toHaveBeenCalledWith("feed:session:user-1:session-12345678", "early-post");
    expect(result.map((post) => post.id).sort()).toEqual(["early-post", "vector-1", "vector-2"]);
  });

  it("backfills a sparse feed with discovery posts placed after personalized ones", async () => {
    jest.spyOn(service as never, "getRedisFeed" as never).mockResolvedValue([] as never);
    jest
      .spyOn(service as never, "getVectorRecommendations" as never)
      .mockResolvedValue([
        { ...makePost("topic-match", "CATEGORY_MATCH"), createdAt: new Date(0) },
      ] as never);
    jest.spyOn(service as never, "getCommunityTrending" as never).mockResolvedValue([] as never);
    const discovery = jest.spyOn(service as never, "getDiscoveryPosts" as never).mockResolvedValue([
      { ...makePost("fresh-1", "DISCOVER"), createdAt: new Date() },
      { ...makePost("fresh-2", "DISCOVER"), createdAt: new Date() },
      { ...makePost("topic-match", "DISCOVER"), createdAt: new Date(0) },
    ] as never);

    const result = await service.generateMixedFeed("user-1", 1, "session-12345678");

    expect(discovery).toHaveBeenCalledWith("user-1", 1, []);
    expect(result).toHaveLength(3);
    expect(result[0].id).toBe("topic-match");
    expect(result[0]._source).toBe("CATEGORY_MATCH");
    expect(result.slice(1).every((post) => post._source === "DISCOVER")).toBe(true);
  });

  it("does not query discovery posts when personalized sources fill the page", async () => {
    jest
      .spyOn(service as never, "getRedisFeed" as never)
      .mockResolvedValue(
        Array.from({ length: 25 }, (_, index) => makePost(`friend-${index}`, "FRIEND")) as never,
      );
    jest
      .spyOn(service as never, "getVectorRecommendations" as never)
      .mockResolvedValue([] as never);
    jest.spyOn(service as never, "getCommunityTrending" as never).mockResolvedValue([] as never);
    const discovery = jest.spyOn(service as never, "getDiscoveryPosts" as never);

    await service.generateMixedFeed("user-1", 1, "session-12345678");

    expect(discovery).not.toHaveBeenCalled();
  });

  it("splits topic matches evenly across the user's topics and matches them regardless of case", async () => {
    const idsByTopic: Record<string, string[]> = {
      gaming: ["g1", "g2", "both"],
      music: ["both", "m1"],
    };
    const categoriesById: Record<string, string[]> = {
      g1: ["Gaming"],
      g2: ["Gaming"],
      m1: ["Music"],
      both: ["Gaming", "Music"],
    };
    const findMany = jest.fn(async (args: any) => {
      if (args.select) {
        const topic = args.where.categories.some.name.equals.toLowerCase();
        return idsByTopic[topic].map((id) => ({ id }));
      }
      return args.where.id.in.map((id: string) => ({
        ...makePost(id, "IGNORED"),
        categories: categoriesById[id].map((name) => ({ id: name, name })),
      }));
    });
    const categoryPrisma = {
      user: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ selectedCategories: ["gaming", "Music", " Gaming "] }),
      },
      post: { findMany },
      like: { findMany: jest.fn().mockResolvedValue([]), groupBy: jest.fn().mockResolvedValue([]) },
      comment: { groupBy: jest.fn().mockResolvedValue([]) },
    };
    const categoryService = new FeedService(categoryPrisma as never, redis as never);

    const result = await (categoryService as any).getCategoryBasedRecommendations("user-1", 1, [
      "seen",
    ]);

    const topicQueries = findMany.mock.calls.filter(([args]: any[]) => args.select);
    // Duplicate topics collapse; each remaining topic gets half of the 50-post pool.
    expect(topicQueries.map(([args]: any[]) => args.where.categories.some.name)).toEqual([
      { equals: "gaming", mode: "insensitive" },
      { equals: "Music", mode: "insensitive" },
    ]);
    expect(topicQueries.every(([args]: any[]) => args.take === 25)).toBe(true);
    expect(topicQueries[0][0].where.id).toEqual({ notIn: ["seen"] });
    // Posts the user already liked are not recommended again.
    expect(topicQueries[0][0].where.likes).toEqual({ none: { userId: "user-1" } });
    // Interleaved by topic, and a post in both topics appears once.
    expect(result.map((post: any) => post.id)).toEqual(["g1", "both", "g2", "m1"]);
    expect(result.find((post: any) => post.id === "g1")._relevance).toBe(0.8);
    expect(result.find((post: any) => post.id === "both")._relevance).toBe(1);
  });

  it("falls back to relevant recently exposed posts when fresh content is insufficient", async () => {
    const friendPosts = Array.from({ length: 6 }, (_, index) =>
      makePost(`friend-${index}`, "FRIEND"),
    );
    jest.spyOn(service as never, "getRedisFeed" as never).mockResolvedValue(friendPosts as never);
    jest
      .spyOn(service as never, "getVectorRecommendations" as never)
      .mockResolvedValue([] as never);
    jest.spyOn(service as never, "getCommunityTrending" as never).mockResolvedValue([] as never);
    redis.zrangebyscore.mockResolvedValue(friendPosts.map((post) => post.id));

    const result = await service.generateMixedFeed("user-1", 1, "session-12345678");

    expect(result).toHaveLength(6);
    expect(new Set(result.map((post) => post.id)).size).toBe(6);
  });

  it("keeps ordering stable within a session but changes it for a new session", () => {
    const candidates = Array.from({ length: 20 }, (_, index) =>
      makePost(`post-${index}`, "FRIEND"),
    );

    const first = (service as any)
      .scoreAndSort(candidates, "session-a")
      .map((post: any) => post.id);
    const repeated = (service as any)
      .scoreAndSort(candidates, "session-a")
      .map((post: any) => post.id);
    const refreshed = (service as any)
      .scoreAndSort(candidates, "session-b")
      .map((post: any) => post.id);

    expect(repeated).toEqual(first);
    expect(refreshed).not.toEqual(first);
  });

  it("keeps the database ranking for community posts and hydrates them for the viewer", async () => {
    const rankingPrisma = {
      user: { findUnique: jest.fn().mockResolvedValue({ communityId: "community-1" }) },
      $queryRaw: jest.fn().mockResolvedValue([{ id: "most-liked" }, { id: "less-liked" }]),
    };
    const rankingService = new FeedService(rankingPrisma as never, redis as never);
    const hydrate = jest
      .spyOn(rankingService as never, "hydratePosts" as never)
      .mockResolvedValue([
        makePost("less-liked", "IGNORED"),
        makePost("most-liked", "IGNORED"),
      ] as never);

    const result = await (rankingService as any).getCommunityTrending("user-1", 1);

    expect(result.map((post: any) => post.id)).toEqual(["most-liked", "less-liked"]);
    expect(result.every((post: any) => post._source === "COMMUNITY")).toBe(true);
    expect(hydrate).toHaveBeenCalledWith(["most-liked", "less-liked"], "user-1");
  });

  it("learns from engagement with someone else's post: vector update and topic affinity", async () => {
    const tasks = { enqueueVectorUpdate: jest.fn() };
    const interactionPrisma = {
      post: {
        findUnique: jest.fn().mockResolvedValue({
          authorId: "author-1",
          categories: [{ name: "Science" }, { name: "Technology" }],
        }),
      },
    };
    const interactionService = new FeedService(
      interactionPrisma as never,
      redis as never,
      tasks as never,
    );
    const now = Date.now();
    const clock = jest.spyOn(Date, "now").mockReturnValue(now);
    const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000;
    redis.hgetall.mockResolvedValue({ science: JSON.stringify({ score: 4, at: fourteenDaysAgo }) });

    try {
      await interactionService.recordInteraction("user-1", "post-1", InteractionType.COMMENT);
    } finally {
      clock.mockRestore();
    }

    expect(tasks.enqueueVectorUpdate).toHaveBeenCalledWith("user-1", "post-1", 1.5);
    const key = "feed:topic-affinity:user-1:v1";
    // The old score halves over one half-life before the new interaction is added.
    expect(pipeline.hset).toHaveBeenCalledWith(
      key,
      "science",
      JSON.stringify({ score: 3.5, at: now }),
    );
    expect(pipeline.hset).toHaveBeenCalledWith(
      key,
      "technology",
      JSON.stringify({ score: 1.5, at: now }),
    );
    expect(pipeline.expire).toHaveBeenCalledWith(key, 60 * 60 * 24 * 60);
  });

  it("ignores engagement with the user's own posts", async () => {
    const tasks = { enqueueVectorUpdate: jest.fn() };
    const interactionPrisma = {
      post: { findUnique: jest.fn().mockResolvedValue({ authorId: "user-1", categories: [] }) },
    };
    const interactionService = new FeedService(
      interactionPrisma as never,
      redis as never,
      tasks as never,
    );

    await interactionService.recordInteraction("user-1", "post-1", InteractionType.LIKE);

    expect(tasks.enqueueVectorUpdate).not.toHaveBeenCalled();
    expect(pipeline.hset).not.toHaveBeenCalled();
  });

  it("adds topics the user keeps engaging with, with a smaller share and lower relevance", async () => {
    const now = Date.now();
    const old = now - 28 * 24 * 60 * 60 * 1000;
    redis.hgetall.mockResolvedValue({
      science: JSON.stringify({ score: 4, at: now }), // learned
      music: JSON.stringify({ score: 2, at: now }), // not enough engagement yet
      sports: JSON.stringify({ score: 8, at: old }), // decayed to 2 over two half-lives
      food: JSON.stringify({ score: 10, at: now }), // already picked
    });
    const findMany = jest.fn(async (args: any) => {
      if (args.select) {
        const topic = args.where.categories.some.name.equals.toLowerCase();
        return [{ id: `${topic}-1` }];
      }
      return args.where.id.in.map((id: string) => ({
        ...makePost(id, "IGNORED"),
        categories: [{ id, name: id.startsWith("food") ? "Food" : "Science" }],
      }));
    });
    const categoryPrisma = {
      user: { findUnique: jest.fn().mockResolvedValue({ selectedCategories: ["Food"] }) },
      post: { findMany },
      like: { findMany: jest.fn().mockResolvedValue([]), groupBy: jest.fn().mockResolvedValue([]) },
      comment: { groupBy: jest.fn().mockResolvedValue([]) },
    };
    const categoryService = new FeedService(categoryPrisma as never, redis as never);

    const result = await (categoryService as any).getCategoryBasedRecommendations("user-1");

    const topicQueries = findMany.mock.calls
      .filter(([args]: any[]) => args.select)
      .map(([args]: any[]) => [args.where.categories.some.name.equals, args.take]);
    expect(topicQueries).toEqual([
      ["Food", 34],
      ["science", 17],
    ]);
    expect(result.find((post: any) => post.id === "food-1")._relevance).toBe(0.8);
    expect(result.find((post: any) => post.id === "science-1")._relevance).toBe(0.6);
  });

  it("only counts posts above the similarity floor as interest matches", async () => {
    const vectorPrisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([{ interestVector: "[0.1,0.2]" }])
        .mockResolvedValueOnce([]),
    };
    const vectorService = new FeedService(vectorPrisma as never, redis as never);
    const categoryPosts = [makePost("topic-match", "CATEGORY_MATCH")];
    const categories = jest
      .spyOn(vectorService as never, "getCategoryBasedRecommendations" as never)
      .mockResolvedValue(categoryPosts as never);

    const result = await (vectorService as any).getVectorRecommendations("user-1", 1);

    const [strings, ...values] = vectorPrisma.$queryRaw.mock.calls[1];
    expect(strings.join("?")).toContain('"contentVector" <=> ?::vector <= ?');
    expect(strings.join("?")).toContain('l."postId" = "Post".id AND l."userId" = ?::text');
    expect(values).toContain(0.7);
    expect(categories).toHaveBeenCalledWith("user-1", 1, []);
    expect(result).toBe(categoryPosts);
  });

  it("always adds topic matches to vector matches and keeps the stronger signal for overlaps", async () => {
    const vectorRows = Array.from({ length: 50 }, (_, index) => ({
      id: `vector-${index}`,
      distance: 0.5,
    }));
    vectorRows[0] = { id: "both", distance: 0.1 }; // similarity 0.9
    const vectorPrisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([{ interestVector: "[0.1,0.2]" }])
        .mockResolvedValueOnce(vectorRows),
    };
    const vectorService = new FeedService(vectorPrisma as never, redis as never);
    jest
      .spyOn(vectorService as never, "hydratePosts" as never)
      .mockResolvedValue(vectorRows.map((row) => makePost(row.id, "IGNORED")) as never);
    jest
      .spyOn(vectorService as never, "getCategoryBasedRecommendations" as never)
      .mockResolvedValue([
        { ...makePost("topic-only", "CATEGORY_MATCH"), _relevance: 0.8 },
        { ...makePost("both", "CATEGORY_MATCH"), _relevance: 0.8 },
      ] as never);

    const result = await (vectorService as any).getVectorRecommendations("user-1", 1, []);

    // Fifty vector matches used to return early and drop every topic match.
    expect(result.map((post: any) => post.id).slice(0, 2)).toEqual(["topic-only", "both"]);
    expect(result).toHaveLength(51);
    const both = result.find((post: any) => post.id === "both");
    expect(both._source).toBe("CATEGORY_MATCH");
    expect(both._relevance).toBe(1);
    const weak = result.find((post: any) => post.id === "vector-1");
    expect(weak._source).toBe("AI_VECTOR");
    expect(weak._relevance).toBeCloseTo((0.5 - 0.3) / 0.3);
  });

  it("reads every session page from the best unseen candidates instead of offset slices", async () => {
    redis.smembers.mockResolvedValue(["seen-1", "seen-2"]);
    const friendFeed = jest
      .spyOn(service as never, "getRedisFeed" as never)
      .mockResolvedValue([] as never);
    const recommendations = jest
      .spyOn(service as never, "getVectorRecommendations" as never)
      .mockResolvedValue([] as never);
    const community = jest
      .spyOn(service as never, "getCommunityTrending" as never)
      .mockResolvedValue([] as never);

    await service.generateMixedFeed("user-1", 3, "session-12345678");

    for (const source of [friendFeed, recommendations, community]) {
      expect(source).toHaveBeenCalledWith("user-1", 1, ["seen-1", "seen-2"]);
    }
  });

  it("reads past excluded posts in the friend feed so they do not shrink it", async () => {
    const ids = Array.from({ length: 40 }, (_, index) => `friend-${index}`);
    const friendRedis = { ...redis, zrevrange: jest.fn().mockResolvedValue(ids) };
    const friendService = new FeedService(prisma as never, friendRedis as never);
    const hydrate = jest
      .spyOn(friendService as never, "hydratePosts" as never)
      .mockResolvedValue([] as never);

    await (friendService as any).getRedisFeed("user-1", 1, ["friend-0", "friend-1"]);

    expect(friendRedis.zrevrange).toHaveBeenCalledWith("feed:user-1:v1", 0, 31);
    expect(hydrate).toHaveBeenCalledWith(ids.slice(2, 32), "user-1");
  });

  it("ranks an older topic match above a fresh post that barely matches", () => {
    jest.spyOn(service as never, "getStableJitter" as never).mockReturnValue(0 as never);
    const dayOld = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const result = (service as any).scoreAndSort([
      { ...makePost("fresh-weak", "AI_VECTOR"), createdAt: new Date(), _relevance: 0.05 },
      { ...makePost("topic-match", "CATEGORY_MATCH"), createdAt: dayOld, _relevance: 0.8 },
    ]);

    expect(result.map((post: any) => post.id)).toEqual(["topic-match", "fresh-weak"]);
  });

  it("keeps a viral post from outweighing relevance through diminishing engagement returns", () => {
    jest.spyOn(service as never, "getStableJitter" as never).mockReturnValue(0 as never);
    const now = new Date();
    const result = (service as any).scoreAndSort([
      { ...makePost("viral", "AI_VECTOR"), createdAt: now, _count: { likes: 40, comments: 0 } },
      { ...makePost("relevant", "CATEGORY_MATCH"), createdAt: now, _relevance: 1 },
    ]);

    expect(result[0].id).toBe("relevant");
  });

  it("spreads one author's posts out so others appear near the top of the page", () => {
    jest.spyOn(service as never, "getStableJitter" as never).mockReturnValue(0 as never);
    const at = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60 * 1000);
    const byAuthor = (id: string, author: string, minutesAgo: number) => ({
      ...makePost(id, "CATEGORY_MATCH"),
      createdAt: at(minutesAgo),
      author: { id: author },
    });

    const result = (service as any).rankForPage([
      byAuthor("a-1", "prolific", 0),
      byAuthor("a-2", "prolific", 10),
      byAuthor("a-3", "prolific", 20),
      byAuthor("b-1", "other", 60),
    ]);

    expect(result.map((post: any) => post.id)).toEqual(["a-1", "b-1", "a-2", "a-3"]);
  });

  it("boosts a meaningfully updated post so changes can resurface", () => {
    const oldCreatedAt = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const candidates = [
      { ...makePost("unchanged", "FRIEND"), createdAt: oldCreatedAt, updatedAt: oldCreatedAt },
      { ...makePost("updated", "FRIEND"), createdAt: oldCreatedAt, updatedAt: new Date() },
    ];

    const result = (service as any).scoreAndSort(candidates, "session-a");

    expect(result[0].id).toBe("updated");
  });
});
