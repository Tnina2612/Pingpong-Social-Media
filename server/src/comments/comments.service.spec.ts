import { NotFoundException } from "@nestjs/common";
import { CommentsService } from "./comments.service";

describe("CommentsService", () => {
  const prisma = {
    comment: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      groupBy: jest.fn(),
    },
    like: {
      groupBy: jest.fn(),
    },
    post: {
      findUnique: jest.fn(),
    },
  };
  const notifications = {
    createNotification: jest.fn(),
  };
  const feed = { recordInteraction: jest.fn() };

  let service: CommentsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CommentsService(prisma as never, notifications as never, feed as never);
  });

  const commentRecord = {
    id: "comment-1",
    content: "Hello",
    mediaUrls: [],
    createdAt: new Date("2026-10-09T00:00:00.000Z"),
    parentId: null,
    author: { id: "author-1", username: "alice", avatar: null },
    likes: [{ userId: "user-1" }],
  };

  const mockCounts = () => {
    prisma.like.groupBy.mockResolvedValue([{ commentId: "comment-1", _count: { _all: 2 } }]);
    prisma.comment.groupBy.mockResolvedValue([{ parentId: "comment-1", _count: { _all: 1 } }]);
  };

  it("returns paginated root comments mapped for the current user", async () => {
    prisma.comment.findMany.mockResolvedValue([commentRecord]);
    mockCounts();

    await expect(service.findByPost("post-1", "user-1", 2)).resolves.toEqual([
      {
        id: "comment-1",
        content: "Hello",
        mediaUrls: [],
        createdAt: commentRecord.createdAt,
        parentId: null,
        author: { id: "author-1", username: "alice", avatar: null },
        isLiked: true,
        stats: { likeCount: 2, replyCount: 1 },
      },
    ]);
    expect(prisma.comment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { postId: "post-1", parentId: null },
        take: 10,
        skip: 10,
        orderBy: { createdAt: "desc" },
      }),
    );
    // Counts are loaded for the returned comments only, not grouped over whole tables.
    expect(prisma.like.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ by: ["commentId"], where: { commentId: { in: ["comment-1"] } } }),
    );
    expect(prisma.comment.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ by: ["parentId"], where: { parentId: { in: ["comment-1"] } } }),
    );
  });

  it("returns replies in chronological order", async () => {
    prisma.comment.findMany.mockResolvedValue([
      { ...commentRecord, likes: [], parentId: "parent-1" },
    ]);
    mockCounts();

    const result = await service.findReplies("parent-1", "user-1");

    expect(result[0]).toEqual(expect.objectContaining({ parentId: "parent-1", isLiked: false }));
    expect(prisma.comment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { parentId: "parent-1" },
        orderBy: { createdAt: "asc" },
      }),
    );
  });

  it("rejects a comment when its post does not exist", async () => {
    prisma.post.findUnique.mockResolvedValue(null);

    await expect(service.create("user-1", { postId: "missing", content: "Hello" })).rejects.toThrow(
      "Original post not found",
    );
    expect(prisma.comment.create).not.toHaveBeenCalled();
  });

  it("rejects a reply when its parent comment does not exist", async () => {
    prisma.post.findUnique.mockResolvedValue({ id: "post-1", authorId: "author-1" });
    prisma.comment.findUnique.mockResolvedValue(null);

    await expect(
      service.create("user-1", {
        postId: "post-1",
        parentId: "missing",
        content: "Hello",
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.comment.create).not.toHaveBeenCalled();
  });

  it("creates a root comment and notifies the post author with a truncated snippet", async () => {
    const content = "x".repeat(120);
    prisma.post.findUnique.mockResolvedValue({ id: "post-1", authorId: "author-1" });
    prisma.comment.create.mockResolvedValue({ id: "comment-1", content });

    await expect(service.create("user-1", { postId: "post-1", content })).resolves.toEqual({
      id: "comment-1",
      content,
    });
    expect(prisma.comment.create).toHaveBeenCalledWith({
      data: { postId: "post-1", content, authorId: "user-1" },
    });
    expect(notifications.createNotification).toHaveBeenCalledWith({
      recipientId: "author-1",
      issuerId: "user-1",
      type: "POST_COMMENT",
      postId: "post-1",
      content: "x".repeat(100),
    });
    expect(feed.recordInteraction).toHaveBeenCalledWith("user-1", "post-1", "COMMENT");
  });

  it("notifies the parent author when creating a reply", async () => {
    prisma.post.findUnique.mockResolvedValue({ id: "post-1", authorId: "post-author" });
    prisma.comment.findUnique.mockResolvedValue({ id: "parent-1", authorId: "parent-author" });
    prisma.comment.create.mockResolvedValue({ id: "reply-1" });

    await service.create("user-1", {
      postId: "post-1",
      parentId: "parent-1",
      content: "Reply",
    });

    expect(notifications.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientId: "parent-author",
        issuerId: "user-1",
        postId: "post-1",
      }),
    );
    // A reply is still engagement with the post, not with the parent comment's author.
    expect(feed.recordInteraction).toHaveBeenCalledWith("user-1", "post-1", "COMMENT");
  });

  it("does not notify a user about their own comment", async () => {
    prisma.post.findUnique.mockResolvedValue({ id: "post-1", authorId: "user-1" });
    prisma.comment.create.mockResolvedValue({ id: "comment-1" });

    await service.create("user-1", { postId: "post-1", content: "My own post" });

    expect(notifications.createNotification).not.toHaveBeenCalled();
    expect(feed.recordInteraction).not.toHaveBeenCalled();
  });
});
