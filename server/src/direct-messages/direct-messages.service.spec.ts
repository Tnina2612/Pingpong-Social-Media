import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { DirectMessagesService } from "./direct-messages.service";

describe("DirectMessagesService", () => {
  const emit = jest.fn();
  const to = jest.fn(() => ({ emit }));
  const gateway = { server: { to } };
  const prisma = {
    user: { findMany: jest.fn() },
    conversation: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    directMessage: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  let service: DirectMessagesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new DirectMessagesService(prisma as never, gateway as never);
  });

  it("trims a recipient search and excludes the current user", async () => {
    prisma.user.findMany.mockResolvedValue([]);

    await service.searchRecipients("user-1", "  alice  ");

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: { not: "user-1" },
          username: { contains: "alice", mode: "insensitive" },
        },
        take: 20,
      }),
    );
  });

  it("does not add a username filter for a blank search", async () => {
    prisma.user.findMany.mockResolvedValue([]);

    await service.searchRecipients("user-1", "   ");

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { not: "user-1" } } }),
    );
  });

  it("lists conversations containing the user and their latest message", async () => {
    const conversations = [{ id: "conversation-1" }];
    prisma.conversation.findMany.mockResolvedValue(conversations);

    await expect(service.getConversations("user-1")).resolves.toBe(conversations);
    expect(prisma.conversation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { OR: [{ userOneId: "user-1" }, { userTwoId: "user-1" }] },
      }),
    );
  });

  it("rejects access to a missing conversation", async () => {
    prisma.conversation.findUnique.mockResolvedValue(null);

    await expect(service.getMessages("user-1", "missing")).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.directMessage.findMany).not.toHaveBeenCalled();
  });

  it("rejects access by a non-participant", async () => {
    prisma.conversation.findUnique.mockResolvedValue({ userOneId: "user-2", userTwoId: "user-3" });

    await expect(service.getMessages("user-1", "conversation-1")).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("returns the newest page, oldest first, to either conversation participant", async () => {
    prisma.conversation.findUnique.mockResolvedValue({ userOneId: "user-2", userTwoId: "user-1" });
    prisma.directMessage.findMany.mockResolvedValue([{ id: "dm-2" }, { id: "dm-1" }]);

    await expect(service.getMessages("user-1", "conversation-1")).resolves.toEqual([
      { id: "dm-1" },
      { id: "dm-2" },
    ]);
    const query = prisma.directMessage.findMany.mock.calls[0][0];
    expect(query).toEqual(
      expect.objectContaining({
        where: { conversationId: "conversation-1" },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 50,
      }),
    );
    expect(query.cursor).toBeUndefined();
  });

  it("loads the page before a cursor and caps the page size", async () => {
    prisma.conversation.findUnique.mockResolvedValue({ userOneId: "user-1", userTwoId: "user-2" });
    prisma.directMessage.findMany.mockResolvedValue([]);

    await service.getMessages("user-1", "conversation-1", "dm-40", 500);

    expect(prisma.directMessage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ cursor: { id: "dm-40" }, skip: 1, take: 100 }),
    );
  });

  it("reuses an existing conversation when creating a message", async () => {
    prisma.conversation.findFirst.mockResolvedValue({ id: "conversation-1" });
    prisma.directMessage.create.mockResolvedValue({ id: "dm-1" });

    await expect(
      service.create("user-1", { receiverId: "user-2", content: "hello" }),
    ).resolves.toEqual({ id: "dm-1" });
    expect(prisma.conversation.create).not.toHaveBeenCalled();
    expect(prisma.directMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { content: "hello", conversationId: "conversation-1", senderId: "user-1" },
      }),
    );
    expect(to).toHaveBeenCalledWith("conversation-1");
    expect(emit).toHaveBeenCalledWith("new-direct-message", { id: "dm-1" });
  });

  it("creates a conversation before its first message", async () => {
    prisma.conversation.findFirst.mockResolvedValue(null);
    prisma.conversation.create.mockResolvedValue({ id: "conversation-new" });
    prisma.directMessage.create.mockResolvedValue({ id: "dm-1" });

    await service.create("user-1", { receiverId: "user-2", content: "hello" });

    expect(prisma.conversation.create).toHaveBeenCalledWith({
      data: { userOneId: "user-1", userTwoId: "user-2" },
    });
  });

  it("rejects updating a missing message", async () => {
    prisma.directMessage.findUnique.mockResolvedValue(null);

    await expect(service.update("user-1", "missing", { content: "edited" })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("rejects updating another user's message", async () => {
    prisma.directMessage.findUnique.mockResolvedValue({ senderId: "user-2" });

    await expect(service.update("user-1", "dm-1", { content: "edited" })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("updates and broadcasts an owned message", async () => {
    prisma.directMessage.findUnique.mockResolvedValue({
      id: "dm-1",
      senderId: "user-1",
      conversationId: "conversation-1",
    });
    prisma.directMessage.update.mockResolvedValue({ id: "dm-1", content: "edited" });

    await expect(service.update("user-1", "dm-1", { content: "edited" })).resolves.toEqual({
      id: "dm-1",
      content: "edited",
    });
    expect(emit).toHaveBeenCalledWith("update-direct-message", {
      id: "dm-1",
      content: "edited",
    });
  });

  it("rejects deleting a missing or unowned message", async () => {
    prisma.directMessage.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({
      senderId: "user-2",
    });

    await expect(service.delete("user-1", "missing")).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.delete("user-1", "dm-1")).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("soft-deletes and broadcasts an owned message", async () => {
    prisma.directMessage.findUnique.mockResolvedValue({
      id: "dm-1",
      senderId: "user-1",
      conversationId: "conversation-1",
    });
    prisma.directMessage.update.mockResolvedValue({ id: "dm-1" });

    await service.delete("user-1", "dm-1");

    expect(prisma.directMessage.update).toHaveBeenCalledWith({
      where: { id: "dm-1" },
      data: { deleted: true, content: null },
    });
    expect(emit).toHaveBeenCalledWith("delete-direct-message", { id: "dm-1" });
  });
});
