import { NotFoundException } from "@nestjs/common";
import { Prisma, TargetLikeType } from "@prisma/client";
import { LikesService } from "./likes.service";

describe("LikesService", () => {
  const prisma = {
    comment: { findUnique: jest.fn() },
    like: { create: jest.fn(), delete: jest.fn() },
    post: { findUnique: jest.fn() },
  };
  const notifications = { createNotification: jest.fn() };
  const feed = { recordInteraction: jest.fn() };

  let service: LikesService;

  const knownPrismaError = (code: string) =>
    new Prisma.PrismaClientKnownRequestError(`Prisma error ${code}`, {
      code,
      clientVersion: "test",
    });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LikesService(prisma as never, notifications as never, feed as never);
  });

  it("rejects a like for a missing post", async () => {
    prisma.post.findUnique.mockResolvedValue(null);

    await expect(
      service.toggleLike("user-1", { targetId: "post-1", type: TargetLikeType.POST }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.like.create).not.toHaveBeenCalled();
  });

  it("rejects a like for a missing comment", async () => {
    prisma.comment.findUnique.mockResolvedValue(null);

    await expect(
      service.toggleLike("user-1", { targetId: "comment-1", type: TargetLikeType.COMMENT }),
    ).rejects.toThrow("Comment not found");
  });

  it("likes a post and notifies its author", async () => {
    prisma.post.findUnique
      .mockResolvedValueOnce({ id: "post-1", authorId: "author-1" })
      .mockResolvedValueOnce({ id: "post-1", authorId: "author-1" });
    prisma.like.create.mockResolvedValue({ id: "like-1" });

    await expect(
      service.toggleLike("user-1", { targetId: "post-1", type: TargetLikeType.POST }),
    ).resolves.toEqual({ isLiked: true });
    expect(prisma.like.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        targetType: TargetLikeType.POST,
        postId: "post-1",
        commentId: null,
      },
    });
    expect(notifications.createNotification).toHaveBeenCalledWith({
      recipientId: "author-1",
      issuerId: "user-1",
      type: "POST_LIKE",
      postId: "post-1",
    });
    expect(feed.recordInteraction).toHaveBeenCalledWith("user-1", "post-1", "LIKE");
  });

  it("does not notify the author when they like their own post", async () => {
    prisma.post.findUnique
      .mockResolvedValueOnce({ id: "post-1", authorId: "user-1" })
      .mockResolvedValueOnce({ id: "post-1", authorId: "user-1" });
    prisma.like.create.mockResolvedValue({ id: "like-1" });

    await service.toggleLike("user-1", { targetId: "post-1", type: TargetLikeType.POST });

    expect(notifications.createNotification).not.toHaveBeenCalled();
    expect(feed.recordInteraction).not.toHaveBeenCalled();
  });

  it("likes a comment without creating a post notification", async () => {
    prisma.comment.findUnique.mockResolvedValue({ id: "comment-1" });
    prisma.like.create.mockResolvedValue({ id: "like-1" });

    await expect(
      service.toggleLike("user-1", {
        targetId: "comment-1",
        type: TargetLikeType.COMMENT,
      }),
    ).resolves.toEqual({ isLiked: true });
    expect(prisma.like.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        targetType: TargetLikeType.COMMENT,
        postId: null,
        commentId: "comment-1",
      },
    });
    expect(notifications.createNotification).not.toHaveBeenCalled();
    expect(feed.recordInteraction).not.toHaveBeenCalled();
  });

  it("removes an existing post like after a unique constraint error", async () => {
    prisma.post.findUnique.mockResolvedValue({ id: "post-1", authorId: "author-1" });
    prisma.like.create.mockRejectedValue(knownPrismaError("P2002"));
    prisma.like.delete.mockResolvedValue({ id: "like-1" });

    await expect(
      service.toggleLike("user-1", { targetId: "post-1", type: TargetLikeType.POST }),
    ).resolves.toEqual({ isLiked: false });
    expect(prisma.like.delete).toHaveBeenCalledWith({
      where: { postId_userId: { postId: "post-1", userId: "user-1" } },
    });
    expect(feed.recordInteraction).not.toHaveBeenCalled();
  });

  it("removes an existing comment like after a unique constraint error", async () => {
    prisma.comment.findUnique.mockResolvedValue({ id: "comment-1" });
    prisma.like.create.mockRejectedValue(knownPrismaError("P2002"));
    prisma.like.delete.mockResolvedValue({ id: "like-1" });

    await service.toggleLike("user-1", {
      targetId: "comment-1",
      type: TargetLikeType.COMMENT,
    });

    expect(prisma.like.delete).toHaveBeenCalledWith({
      where: { commentId_userId: { commentId: "comment-1", userId: "user-1" } },
    });
  });

  it("treats an already deleted like as unliked", async () => {
    prisma.post.findUnique.mockResolvedValue({ id: "post-1", authorId: "author-1" });
    prisma.like.create.mockRejectedValue(knownPrismaError("P2002"));
    prisma.like.delete.mockRejectedValue(knownPrismaError("P2025"));

    await expect(
      service.toggleLike("user-1", { targetId: "post-1", type: TargetLikeType.POST }),
    ).resolves.toEqual({ isLiked: false });
  });

  it("rethrows unexpected create and delete errors", async () => {
    prisma.post.findUnique.mockResolvedValue({ id: "post-1", authorId: "author-1" });
    prisma.like.create.mockRejectedValueOnce(new Error("create failed"));

    await expect(
      service.toggleLike("user-1", { targetId: "post-1", type: TargetLikeType.POST }),
    ).rejects.toThrow("create failed");

    prisma.like.create.mockRejectedValueOnce(knownPrismaError("P2002"));
    prisma.like.delete.mockRejectedValueOnce(new Error("delete failed"));

    await expect(
      service.toggleLike("user-1", { targetId: "post-1", type: TargetLikeType.POST }),
    ).rejects.toThrow("delete failed");
  });
});
