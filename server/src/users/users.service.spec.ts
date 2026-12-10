import { BadRequestException } from "@nestjs/common";
import { AttachmentType } from "@prisma/client";
import { UsersService } from "./users.service";

describe("UsersService.deleteMe", () => {
  const transaction = {
    attachment: { deleteMany: jest.fn() },
    member: { deleteMany: jest.fn(), update: jest.fn() },
    message: { deleteMany: jest.fn() },
    role: { findFirst: jest.fn() },
    server: { delete: jest.fn(), update: jest.fn() },
    user: { delete: jest.fn() },
  };
  const pipeline = { del: jest.fn(), exec: jest.fn() };
  const redis = { pipeline: jest.fn(() => pipeline) };
  const prisma = {
    attachment: { findMany: jest.fn() },
    user: { findUnique: jest.fn() },
    $transaction: jest.fn((callback: (client: typeof transaction) => unknown) =>
      callback(transaction),
    ),
  };
  const cloudinary = { deleteFile: jest.fn() };

  let service: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    pipeline.exec.mockResolvedValue([]);
    cloudinary.deleteFile.mockResolvedValue({ result: "ok" });
    service = new UsersService(redis as never, prisma as never, cloudinary as never);
  });

  it("rejects an incorrect confirmation phrase before deleting data", async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "person@example.com",
      username: "person",
      ownedServers: [],
      sentRequests: [],
      receivedRequests: [],
    });

    await expect(service.deleteMe("user-1", "DELETE person")).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.attachment.findMany).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("transfers populated communities, deletes empty communities, and removes the user", async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "person@example.com",
      username: "person",
      ownedServers: [
        {
          id: "server-transfer",
          iconUrl: null,
          members: [{ id: "member-2", userId: "user-2" }],
        },
        { id: "server-delete", iconUrl: "https://cdn.test/server.png", members: [] },
      ],
      sentRequests: [{ receiverId: "friend-1" }],
      receivedRequests: [{ requesterId: "friend-2" }],
    });
    prisma.attachment.findMany.mockResolvedValue([
      { id: "attachment-1", publicId: "post-image", type: AttachmentType.IMAGE },
      { id: "attachment-2", publicId: "voice-clip", type: AttachmentType.AUDIO },
    ]);
    transaction.role.findFirst.mockResolvedValue({ id: "admin-role" });

    await expect(service.deleteMe("user-1", "DELETE @person")).resolves.toEqual({
      message: "Account deleted successfully",
    });

    expect(transaction.server.update).toHaveBeenCalledWith({
      where: { id: "server-transfer" },
      data: { ownerId: "user-2" },
    });
    expect(transaction.member.update).toHaveBeenCalledWith({
      where: { id: "member-2" },
      data: { roles: { connect: { id: "admin-role" } } },
    });
    expect(transaction.server.delete).toHaveBeenCalledWith({ where: { id: "server-delete" } });
    expect(transaction.attachment.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["attachment-1", "attachment-2"] } },
    });
    expect(transaction.message.deleteMany).toHaveBeenCalledWith({
      where: { sender: { userId: "user-1" } },
    });
    expect(transaction.member.deleteMany).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(transaction.user.delete).toHaveBeenCalledWith({ where: { id: "user-1" } });
    expect(cloudinary.deleteFile).toHaveBeenCalledWith("post-image", "image");
    expect(cloudinary.deleteFile).toHaveBeenCalledWith("voice-clip", "video");
    expect(pipeline.del).toHaveBeenCalledWith("feed:user-1:v1");
    expect(pipeline.del).toHaveBeenCalledWith("feed:friend-1:v1");
    expect(pipeline.del).toHaveBeenCalledWith("feed:friend-2:v1");
  });
});

describe("UsersService.getMe", () => {
  const prisma = {
    user: { findUnique: jest.fn() },
    friendship: { findMany: jest.fn() },
  };
  let service: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UsersService({} as never, prisma as never, {} as never);
  });

  it("counts each community once, including communities the user owns", async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      username: "alex",
      email: "alex@example.com",
      avatar: null,
      bio: null,
      createdAt: new Date("2026-01-01"),
      selectedCategories: ["music"],
      // One owned server plus one joined server: two memberships.
      _count: { posts: 3, memberships: 2, sentRequests: 1, receivedRequests: 1 },
    });
    prisma.friendship.findMany.mockResolvedValue([]);

    const profile = await service.getMe("user-1");

    expect(profile.stats).toEqual({ postCount: 3, friendCount: 2, communityCount: 2 });
  });
});

describe("UsersService.updateMe avatar uploads", () => {
  const OLD_AVATAR = "https://res.cloudinary.com/demo/image/upload/v1/Pingpong-uploads/old.png";
  const NEW_AVATAR = "https://res.cloudinary.com/demo/image/upload/v1/Pingpong-uploads/new.png";
  const transaction = {
    user: { findUnique: jest.fn(), update: jest.fn() },
    attachment: { findUnique: jest.fn(), update: jest.fn() },
  };
  const prisma = {
    user: { findUnique: jest.fn(), count: jest.fn() },
    server: { count: jest.fn() },
    attachment: { findFirst: jest.fn(), delete: jest.fn() },
    $transaction: jest.fn((callback: (client: typeof transaction) => unknown) =>
      callback(transaction),
    ),
  };
  const cloudinary = { deleteFile: jest.fn() };
  let service: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.count.mockResolvedValue(0);
    prisma.server.count.mockResolvedValue(0);
    transaction.user.findUnique.mockResolvedValue({ avatar: OLD_AVATAR });
    transaction.user.update.mockImplementation(({ data }) =>
      Promise.resolve({ id: "user-1", avatar: data.avatar ?? OLD_AVATAR }),
    );
    cloudinary.deleteFile.mockResolvedValue({ result: "ok" });
    service = new UsersService({} as never, prisma as never, cloudinary as never);
  });

  it("claims an uploaded image as the avatar and removes the replaced upload", async () => {
    transaction.attachment.findUnique.mockResolvedValue({
      id: "att-new",
      url: NEW_AVATAR,
      status: "TEMP",
      type: AttachmentType.IMAGE,
    });
    prisma.attachment.findFirst.mockResolvedValue({
      id: "att-old",
      publicId: "Pingpong-uploads/old",
      type: AttachmentType.IMAGE,
    });

    const result = await service.updateMe("user-1", { avatarAttachmentId: "att-new" });

    expect(transaction.attachment.update).toHaveBeenCalledWith({
      where: { id: "att-new" },
      data: { status: "USED" },
    });
    expect(transaction.user.update.mock.calls[0][0].data).toEqual({ avatar: NEW_AVATAR });
    expect(result.avatar).toBe(NEW_AVATAR);
    expect(cloudinary.deleteFile).toHaveBeenCalledWith("Pingpong-uploads/old", "image");
    expect(prisma.attachment.delete).toHaveBeenCalledWith({ where: { id: "att-old" } });
  });

  it.each([
    ["an already used upload", { status: "USED", type: AttachmentType.IMAGE }],
    ["a non-image upload", { status: "TEMP", type: AttachmentType.VIDEO }],
  ])("rejects %s", async (_label, attachment) => {
    transaction.attachment.findUnique.mockResolvedValue({
      id: "att",
      url: NEW_AVATAR,
      ...attachment,
    });

    await expect(service.updateMe("user-1", { avatarAttachmentId: "att" })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(transaction.user.update).not.toHaveBeenCalled();
  });

  it("keeps a replaced avatar file that another profile still uses", async () => {
    transaction.attachment.findUnique.mockResolvedValue({
      id: "att-new",
      url: NEW_AVATAR,
      status: "TEMP",
      type: AttachmentType.IMAGE,
    });
    prisma.attachment.findFirst.mockResolvedValue({
      id: "att-old",
      publicId: "Pingpong-uploads/old",
      type: AttachmentType.IMAGE,
    });
    prisma.user.count.mockResolvedValue(1);

    await service.updateMe("user-1", { avatarAttachmentId: "att-new" });

    expect(cloudinary.deleteFile).not.toHaveBeenCalled();
  });

  it("removes the avatar when null is sent and leaves external photos untouched", async () => {
    transaction.user.findUnique.mockResolvedValue({
      avatar: "https://lh3.googleusercontent.com/a",
    });
    transaction.user.update.mockResolvedValue({ id: "user-1", avatar: null });
    prisma.attachment.findFirst.mockResolvedValue(null);

    const result = await service.updateMe("user-1", { avatar: null });

    expect(transaction.user.update.mock.calls[0][0].data).toEqual({ avatar: null });
    expect(result.avatar).toBeNull();
    expect(cloudinary.deleteFile).not.toHaveBeenCalled();
  });
});
