import { withPostEngagement } from "./post-engagement";

describe("withPostEngagement", () => {
  const prisma = {
    like: { groupBy: jest.fn(), findMany: jest.fn() },
    comment: { groupBy: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does not query when there are no posts", async () => {
    await expect(withPostEngagement(prisma as never, [], "viewer-1")).resolves.toEqual([]);
    expect(prisma.like.groupBy).not.toHaveBeenCalled();
    expect(prisma.comment.groupBy).not.toHaveBeenCalled();
  });

  it("counts only the requested posts and marks the viewer's likes", async () => {
    prisma.like.groupBy.mockResolvedValue([{ postId: "post-1", _count: { _all: 3 } }]);
    prisma.comment.groupBy.mockResolvedValue([{ postId: "post-2", _count: { _all: 4 } }]);
    prisma.like.findMany.mockResolvedValue([{ postId: "post-2" }]);

    const result = await withPostEngagement(
      prisma as never,
      [
        { id: "post-1", content: "first" },
        { id: "post-2", content: "second" },
      ],
      "viewer-1",
    );

    expect(result).toEqual([
      { id: "post-1", content: "first", _count: { likes: 3, comments: 0 }, isLiked: false },
      { id: "post-2", content: "second", _count: { likes: 0, comments: 4 }, isLiked: true },
    ]);
    const scopedToPosts = { postId: { in: ["post-1", "post-2"] } };
    expect(prisma.like.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ by: ["postId"], where: scopedToPosts }),
    );
    expect(prisma.comment.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ by: ["postId"], where: scopedToPosts }),
    );
    expect(prisma.like.findMany).toHaveBeenCalledWith({
      where: { userId: "viewer-1", ...scopedToPosts },
      select: { postId: true },
    });
  });

  it("leaves like state unset when there is no viewer", async () => {
    prisma.like.groupBy.mockResolvedValue([]);
    prisma.comment.groupBy.mockResolvedValue([]);

    const [post] = await withPostEngagement(prisma as never, [{ id: "post-1" }]);

    expect(post).toEqual({ id: "post-1", _count: { likes: 0, comments: 0 } });
    expect(prisma.like.findMany).not.toHaveBeenCalled();
  });
});
