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
    exec: jest.fn(),
  };
  const redis = {
    get: jest.fn(),
    del: jest.fn(),
    srem: jest.fn(),
    smembers: jest.fn(),
    zrangebyscore: jest.fn(),
    pipeline: jest.fn(() => pipeline),
  };
  let service: FeedService;

  beforeEach(() => {
    jest.clearAllMocks();
    redis.get.mockResolvedValue(null);
    redis.smembers.mockResolvedValue([]);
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

    expect(discovery).toHaveBeenCalledWith("user-1", 1);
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

  it("matches onboarding topics to post categories regardless of case", async () => {
    const categoryPrisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ selectedCategories: ["gaming", "Music"] }),
      },
      post: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { ...makePost("p1", "IGNORED"), categories: [{ id: "c1", name: "Gaming" }] },
          ]),
      },
      like: { findMany: jest.fn().mockResolvedValue([]), groupBy: jest.fn().mockResolvedValue([]) },
      comment: { groupBy: jest.fn().mockResolvedValue([]) },
    };
    const categoryService = new FeedService(categoryPrisma as never, redis as never);

    const result = await (categoryService as any).getCategoryBasedRecommendations("user-1", 1);

    const where = categoryPrisma.post.findMany.mock.calls[0][0].where;
    expect(where.categories.some.name).toEqual({ in: ["gaming", "Music"], mode: "insensitive" });
    expect(result[0]._confidence).toBe(0.5);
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
