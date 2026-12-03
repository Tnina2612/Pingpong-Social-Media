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

  it("reuses a session page ordering while hydrating current post data", async () => {
    redis.get.mockResolvedValue(
      JSON.stringify([
        { id: "post-2", source: "AI_VECTOR", confidence: 0.8 },
        { id: "post-1", source: "FRIEND", confidence: 1 },
      ]),
    );
    jest
      .spyOn(service as never, "hydratePosts" as never)
      .mockResolvedValue([
        { ...makePost("post-1", "IGNORED"), content: "updated content" },
        { ...makePost("post-2", "IGNORED") },
      ] as never);
    const friendFeed = jest.spyOn(service as never, "getRedisFeed" as never);

    const result = await service.generateMixedFeed("user-1", 1, "session-12345678");

    expect(result.map((post) => post.id)).toEqual(["post-2", "post-1"]);
    expect(result[1].content).toBe("updated content");
    expect(result[0]._source).toBe("AI_VECTOR");
    expect(friendFeed).not.toHaveBeenCalled();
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
