import { BadRequestException, NotFoundException } from "@nestjs/common";
import { FriendshipsService } from "./friendships.service";

describe("FriendshipsService", () => {
  const prisma = {
    friendship: {
      create: jest.fn(),
      delete: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  };
  const notifications = { createNotification: jest.fn() };

  let service: FriendshipsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new FriendshipsService(prisma as never, notifications as never);
  });

  it("prevents users from sending requests to themselves", async () => {
    await expect(service.sendRequest("user-1", "user-1")).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("rejects a request when the receiver does not exist", async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.sendRequest("user-1", "missing")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it.each([
    ["ACCEPTED", "user-1", "You are already friends."],
    ["BLOCKED", "user-1", "Cannot send friend request."],
    ["PENDING", "user-1", "Friend request already sent."],
    ["PENDING", "user-2", "This user has already sent you a friend request. Please accept it."],
  ])("rejects an existing %s relationship", async (status, requesterId, message) => {
    prisma.user.findUnique.mockResolvedValue({ id: "user-2" });
    prisma.friendship.findFirst.mockResolvedValue({ status, requesterId });

    await expect(service.sendRequest("user-1", "user-2")).rejects.toThrow(message);
    expect(prisma.friendship.create).not.toHaveBeenCalled();
  });

  it("creates a pending request and notification", async () => {
    const friendship = { id: "friendship-1", status: "PENDING" };
    prisma.user.findUnique.mockResolvedValue({ id: "user-2" });
    prisma.friendship.findFirst.mockResolvedValue(null);
    prisma.friendship.create.mockResolvedValue(friendship);

    await expect(service.sendRequest("user-1", "user-2")).resolves.toEqual(friendship);
    expect(prisma.friendship.create).toHaveBeenCalledWith({
      data: { requesterId: "user-1", receiverId: "user-2", status: "PENDING" },
    });
    expect(notifications.createNotification).toHaveBeenCalledWith({
      recipientId: "user-2",
      issuerId: "user-1",
      type: "FRIEND_REQUEST",
    });
  });

  it("accepts a pending request and notifies its requester", async () => {
    prisma.friendship.findUnique.mockResolvedValue({ id: "friendship-1", status: "PENDING" });
    prisma.friendship.update.mockResolvedValue({ id: "friendship-1", status: "ACCEPTED" });

    await expect(service.acceptRequest("user-2", "user-1")).resolves.toEqual({
      id: "friendship-1",
      status: "ACCEPTED",
    });
    expect(prisma.friendship.update).toHaveBeenCalledWith({
      where: { id: "friendship-1" },
      data: { status: "ACCEPTED" },
    });
    expect(notifications.createNotification).toHaveBeenCalledWith({
      recipientId: "user-1",
      issuerId: "user-2",
      type: "FRIEND_ACCEPT",
    });
  });

  it.each([
    null,
    { id: "friendship-1", status: "ACCEPTED" },
  ])("rejects a missing or non-pending request during acceptance", async (friendship) => {
    prisma.friendship.findUnique.mockResolvedValue(friendship);

    await expect(service.acceptRequest("user-2", "user-1")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("rejects a pending request by deleting it", async () => {
    prisma.friendship.findUnique.mockResolvedValue({ id: "friendship-1", status: "PENDING" });
    prisma.friendship.delete.mockResolvedValue({ id: "friendship-1" });

    await expect(service.rejectRequest("user-2", "user-1")).resolves.toEqual({
      id: "friendship-1",
    });
    expect(prisma.friendship.delete).toHaveBeenCalledWith({ where: { id: "friendship-1" } });
  });

  it("rejects removal when no accepted friendship exists", async () => {
    prisma.friendship.findFirst.mockResolvedValue(null);

    await expect(service.removeFriend("user-1", "user-2")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("removes an accepted friendship in either direction", async () => {
    prisma.friendship.findFirst.mockResolvedValue({ id: "friendship-1" });
    prisma.friendship.delete.mockResolvedValue({ id: "friendship-1" });

    await service.removeFriend("user-1", "user-2");

    expect(prisma.friendship.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [
          { requesterId: "user-1", receiverId: "user-2" },
          { requesterId: "user-2", receiverId: "user-1" },
        ],
        status: "ACCEPTED",
      },
    });
    expect(prisma.friendship.delete).toHaveBeenCalledWith({ where: { id: "friendship-1" } });
  });

  it("prevents users from blocking themselves", async () => {
    await expect(service.blockUser("user-1", "user-1")).rejects.toBeInstanceOf(BadRequestException);
  });

  it("updates a relationship when the blocker is already the requester", async () => {
    prisma.friendship.findFirst.mockResolvedValue({
      id: "friendship-1",
      requesterId: "user-1",
    });
    prisma.friendship.update.mockResolvedValue({ id: "friendship-1", status: "BLOCKED" });

    await service.blockUser("user-1", "user-2");

    expect(prisma.friendship.update).toHaveBeenCalledWith({
      where: { id: "friendship-1" },
      data: { status: "BLOCKED" },
    });
    expect(prisma.friendship.create).not.toHaveBeenCalled();
  });

  it("reverses a relationship before blocking when the target was the requester", async () => {
    prisma.friendship.findFirst.mockResolvedValue({
      id: "friendship-1",
      requesterId: "user-2",
    });
    prisma.friendship.delete.mockResolvedValue({ id: "friendship-1" });
    prisma.friendship.create.mockResolvedValue({ id: "friendship-2", status: "BLOCKED" });

    await service.blockUser("user-1", "user-2");

    expect(prisma.friendship.delete).toHaveBeenCalledWith({ where: { id: "friendship-1" } });
    expect(prisma.friendship.create).toHaveBeenCalledWith({
      data: { requesterId: "user-1", receiverId: "user-2", status: "BLOCKED" },
    });
  });

  it("creates a blocked relationship when none exists", async () => {
    prisma.friendship.findFirst.mockResolvedValue(null);
    prisma.friendship.create.mockResolvedValue({ id: "friendship-1", status: "BLOCKED" });

    await service.blockUser("user-1", "user-2");

    expect(prisma.friendship.create).toHaveBeenCalledWith({
      data: { requesterId: "user-1", receiverId: "user-2", status: "BLOCKED" },
    });
  });

  it("unblocks a blocked user", async () => {
    prisma.friendship.findUnique.mockResolvedValue({ id: "friendship-1", status: "BLOCKED" });
    prisma.friendship.delete.mockResolvedValue({ id: "friendship-1" });

    await service.unblockUser("user-1", "user-2");

    expect(prisma.friendship.delete).toHaveBeenCalledWith({ where: { id: "friendship-1" } });
  });

  it("rejects unblocking when no block exists", async () => {
    prisma.friendship.findUnique.mockResolvedValue({ id: "friendship-1", status: "ACCEPTED" });

    await expect(service.unblockUser("user-1", "user-2")).rejects.toBeInstanceOf(NotFoundException);
  });

  it("maps each accepted friendship to the other user", async () => {
    prisma.friendship.findMany.mockResolvedValue([
      {
        requesterId: "user-1",
        requester: { id: "user-1" },
        receiver: { id: "user-2", username: "two" },
      },
      {
        requesterId: "user-3",
        requester: { id: "user-3", username: "three" },
        receiver: { id: "user-1" },
      },
    ]);

    await expect(service.listFriends("user-1")).resolves.toEqual([
      { id: "user-2", username: "two" },
      { id: "user-3", username: "three" },
    ]);
  });

  it("maps incoming and outgoing requests to their users", async () => {
    prisma.friendship.findMany
      .mockResolvedValueOnce([{ requester: { id: "user-2" } }])
      .mockResolvedValueOnce([{ receiver: { id: "user-3" } }]);

    await expect(service.listIncomingRequests("user-1")).resolves.toEqual([{ id: "user-2" }]);
    await expect(service.listOutgoingRequests("user-1")).resolves.toEqual([{ id: "user-3" }]);
  });

  it("lets the requester cancel only their own pending request", async () => {
    prisma.friendship.findUnique.mockResolvedValueOnce({ id: "f-1", status: "PENDING" });

    await service.cancelRequest("user-1", "user-2");

    expect(prisma.friendship.findUnique).toHaveBeenCalledWith({
      where: { requesterId_receiverId: { requesterId: "user-1", receiverId: "user-2" } },
    });
    expect(prisma.friendship.delete).toHaveBeenCalledWith({ where: { id: "f-1" } });
  });

  it.each([
    ["no request", null],
    ["an accepted friendship", { id: "f-1", status: "ACCEPTED" }],
    ["a block", { id: "f-1", status: "BLOCKED" }],
  ])("refuses to cancel %s", async (_label, existing) => {
    prisma.friendship.findUnique.mockResolvedValueOnce(existing);

    await expect(service.cancelRequest("user-1", "user-2")).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.friendship.delete).not.toHaveBeenCalled();
  });

  it("includes when each request was sent", async () => {
    const requestedAt = new Date("2026-12-01T10:00:00.000Z");
    prisma.friendship.findMany.mockResolvedValueOnce([
      { createdAt: requestedAt, requester: { id: "user-2", username: "two" } },
    ]);

    await expect(service.listIncomingRequests("user-1")).resolves.toEqual([
      { id: "user-2", username: "two", requestedAt },
    ]);
  });

  it("lists only the users this user blocked", async () => {
    prisma.friendship.findMany.mockResolvedValueOnce([{ receiver: { id: "user-9" } }]);

    await expect(service.listBlockedUsers("user-1")).resolves.toEqual([{ id: "user-9" }]);
    expect(prisma.friendship.findMany.mock.calls[0][0].where).toEqual({
      requesterId: "user-1",
      status: "BLOCKED",
    });
  });
});
