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
  const redis = {};
  let service: FeedService;

  beforeEach(() => {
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
});
