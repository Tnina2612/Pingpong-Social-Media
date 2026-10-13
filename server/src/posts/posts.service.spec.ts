import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { AttachmentType } from "@prisma/client";
import { PostsService } from "./posts.service";

jest.mock("src/redis/sentry-trace", () => ({ getSentryTraceFields: () => [] }));

describe("PostsService", () => {
  const transaction = {
    post: { create: jest.fn() },
    attachment: { findMany: jest.fn(), updateMany: jest.fn() },
  };
  const prisma = {
    post: { findMany: jest.fn(), findUnique: jest.fn(), delete: jest.fn() },
    $transaction: jest.fn((callback: (client: typeof transaction) => unknown) =>
      callback(transaction),
    ),
  };
  const uploadService = { deleteAttachment: jest.fn() };
  const feedService = {
    pushPostToFriends: jest.fn(),
    generateMixedFeed: jest.fn(),
    invalidateFriendsCache: jest.fn(),
  };
  const redis = { xadd: jest.fn() };
  let service: PostsService;

  const createdAt = new Date("2026-10-09T12:00:00.000Z");
  const storedPost = {
    id: "post-1",
    content: "hello",
    createdAt,
    author: { id: "user-1", username: "alice", avatar: null },
    attachments: [],
    likes: [],
    _count: { likes: 2, comments: 3 },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "log").mockImplementation();
    jest.spyOn(console, "error").mockImplementation();
    redis.xadd.mockResolvedValue("stream-id");
    feedService.pushPostToFriends.mockResolvedValue(undefined);
    feedService.invalidateFriendsCache.mockResolvedValue(undefined);
    uploadService.deleteAttachment.mockResolvedValue({ message: "deleted" });
    service = new PostsService(
      prisma as never,
      uploadService as never,
      feedService as never,
      redis as never,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("paginates, maps counts, and detects the current user's like", async () => {
    prisma.post.findMany.mockResolvedValue([
      { ...storedPost, likes: [{ userId: "user-1" }], attachments: undefined },
    ]);

    await expect(service.findAll("user-1", 3)).resolves.toEqual([
      {
        id: "post-1",
        content: "hello",
        attachments: [],
        createdAt,
        author: { id: "user-1", username: "alice", avatar: null },
        isLiked: true,
        stats: { likeCount: 2, commentCount: 3 },
        feedSource: undefined,
      },
    ]);
    expect(prisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 20, skip: 40 }),
    );
  });

  it("creates a text post, queues ML processing, and fans it out", async () => {
    transaction.post.create.mockResolvedValue({ id: "post-1", content: "hello", createdAt });

    await expect(service.create("user-1", { content: "hello" })).resolves.toEqual({
      message: "Create post successfully",
    });
    expect(redis.xadd).toHaveBeenCalledWith(
      "ml-stream",
      "*",
      "type",
      "PROCESS_NEW_POST",
      "data",
      JSON.stringify({ postId: "post-1", content: "hello", imageUrls: [] }),
    );
    expect(feedService.pushPostToFriends).toHaveBeenCalledWith(
      "user-1",
      "post-1",
      createdAt.getTime(),
    );
  });

  it("claims valid attachments and sends only image URLs to the ML worker", async () => {
    transaction.post.create.mockResolvedValue({ id: "post-1", content: "hello", createdAt });
    transaction.attachment.findMany.mockResolvedValue([
      { id: "image", type: AttachmentType.IMAGE, url: "https://cdn/image" },
      { id: "video", type: AttachmentType.VIDEO, url: "https://cdn/video" },
    ]);

    await service.create("user-1", {
      content: "hello",
      attachmentIds: ["image", "video"],
    });

    expect(transaction.attachment.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["image", "video"] } },
      data: { postId: "post-1", status: "USED" },
    });
    expect(redis.xadd).toHaveBeenCalledWith(
      "ml-stream",
      "*",
      "type",
      "PROCESS_NEW_POST",
      "data",
      JSON.stringify({ postId: "post-1", content: "hello", imageUrls: ["https://cdn/image"] }),
    );
  });

  it("rejects attachment IDs that are not all available temporary uploads", async () => {
    transaction.post.create.mockResolvedValue({ id: "post-1", content: "hello", createdAt });
    transaction.attachment.findMany.mockResolvedValue([{ id: "image" }]);

    await expect(
      service.create("user-1", { content: "hello", attachmentIds: ["image", "missing"] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction.attachment.updateMany).not.toHaveBeenCalled();
    expect(redis.xadd).not.toHaveBeenCalled();
  });

  it("returns promptly if asynchronous feed fan-out fails", async () => {
    transaction.post.create.mockResolvedValue({ id: "post-1", content: "hello", createdAt });
    feedService.pushPostToFriends.mockRejectedValue(new Error("Redis unavailable"));

    await expect(service.create("user-1", { content: "hello" })).resolves.toEqual({
      message: "Create post successfully",
    });
    await Promise.resolve();
    expect(console.error).toHaveBeenCalledWith("Failed to push feed:", expect.any(Error));
  });

  it("maps posts supplied by the mixed-feed service", async () => {
    feedService.generateMixedFeed.mockResolvedValue([
      {
        ...storedPost,
        isLiked: false,
        stats: { likeCount: 7, commentCount: 8 },
        _source: "AI_VECTOR",
      },
    ]);

    const [post] = await service.getFeed("user-1", 2);

    expect(feedService.generateMixedFeed).toHaveBeenCalledWith("user-1", 2, undefined);
    expect(post).toEqual(
      expect.objectContaining({
        id: "post-1",
        isLiked: false,
        stats: { likeCount: 7, commentCount: 8 },
        feedSource: "AI_VECTOR",
      }),
    );
  });

  it("forwards the feed session so pagination remains duplicate-free", async () => {
    feedService.generateMixedFeed.mockResolvedValue([]);

    await service.getFeed("user-1", 3, "session-12345678");

    expect(feedService.generateMixedFeed).toHaveBeenCalledWith("user-1", 3, "session-12345678");
  });

  it("returns a mapped post by id", async () => {
    prisma.post.findUnique.mockResolvedValue(storedPost);

    await expect(service.findById("post-1", "user-1")).resolves.toEqual(
      expect.objectContaining({ id: "post-1", isLiked: false }),
    );
  });

  it("throws when a requested post does not exist", async () => {
    prisma.post.findUnique.mockResolvedValue(null);

    await expect(service.findById("missing", "user-1")).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects deleting a missing post", async () => {
    prisma.post.findUnique.mockResolvedValue(null);

    await expect(service.deletePost("missing", "user-1")).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects deleting another user's post", async () => {
    prisma.post.findUnique.mockResolvedValue({ ...storedPost, authorId: "user-2" });

    await expect(service.deletePost("post-1", "user-1")).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.post.delete).not.toHaveBeenCalled();
  });

  it("deletes each attachment exactly once before deleting the post", async () => {
    prisma.post.findUnique.mockResolvedValue({
      ...storedPost,
      authorId: "user-1",
      attachments: [
        { publicId: "image-id", type: AttachmentType.IMAGE },
        { publicId: "audio-id", type: AttachmentType.AUDIO },
      ],
    });
    prisma.post.delete.mockResolvedValue(storedPost);

    await expect(service.deletePost("post-1", "user-1")).resolves.toEqual({
      message: "Post and associated media deleted successfully",
    });
    expect(uploadService.deleteAttachment).toHaveBeenCalledTimes(2);
    expect(uploadService.deleteAttachment).toHaveBeenCalledWith({
      publicId: "image-id",
      attachmentType: AttachmentType.IMAGE,
    });
    expect(uploadService.deleteAttachment).toHaveBeenCalledWith({
      publicId: "audio-id",
      attachmentType: AttachmentType.AUDIO,
    });
    expect(prisma.post.delete).toHaveBeenCalledWith({ where: { id: "post-1" } });
    expect(feedService.invalidateFriendsCache).toHaveBeenCalledWith("user-1");
  });

  it("does not delete the database post when media deletion fails", async () => {
    prisma.post.findUnique.mockResolvedValue({
      ...storedPost,
      authorId: "user-1",
      attachments: [{ publicId: "image-id", type: AttachmentType.IMAGE }],
    });
    uploadService.deleteAttachment.mockRejectedValue(new Error("Cloudinary unavailable"));

    await expect(service.deletePost("post-1", "user-1")).rejects.toThrow("Cloudinary unavailable");
    expect(prisma.post.delete).not.toHaveBeenCalled();
  });
});
