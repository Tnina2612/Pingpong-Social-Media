import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { ChannelType } from "@prisma/client";
import { ChannelService } from "./channel.service";

describe("ChannelService", () => {
  const transaction = {
    channel: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  const prisma = {
    channel: {
      create: jest.fn(),
      delete: jest.fn(),
      findUnique: jest.fn(),
    },
    server: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn((callback: (client: typeof transaction) => unknown) =>
      callback(transaction),
    ),
  };

  let service: ChannelService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ChannelService(prisma as never);
  });

  it("rejects channel creation when the server does not exist", async () => {
    prisma.server.findUnique.mockResolvedValue(null);

    await expect(
      service.create("user-1", {
        serverId: "server-1",
        name: "general",
        type: ChannelType.TEXT,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.channel.create).not.toHaveBeenCalled();
  });

  it("creates a channel and maps its message count", async () => {
    prisma.server.findUnique.mockResolvedValue({ id: "server-1" });
    prisma.channel.create.mockResolvedValue({
      id: "channel-1",
      name: "general",
      type: ChannelType.TEXT,
      _count: { messages: 3 },
    });

    await expect(
      service.create("user-1", {
        serverId: "server-1",
        name: "general",
        type: ChannelType.TEXT,
      }),
    ).resolves.toEqual({
      id: "channel-1",
      name: "general",
      type: ChannelType.TEXT,
      messageCount: 3,
    });
    expect(prisma.channel.create).toHaveBeenCalledWith({
      data: { name: "general", type: ChannelType.TEXT, serverId: "server-1" },
      include: { _count: { select: { messages: true } } },
    });
  });

  it("returns a channel by id", async () => {
    prisma.channel.findUnique.mockResolvedValue({
      id: "channel-1",
      name: "voice",
      type: ChannelType.VOICE,
      _count: { messages: 0 },
    });

    await expect(service.findById("channel-1", "user-1")).resolves.toEqual({
      id: "channel-1",
      name: "voice",
      type: ChannelType.VOICE,
      messageCount: 0,
    });
  });

  it("throws when a channel cannot be found", async () => {
    prisma.channel.findUnique.mockResolvedValue(null);

    await expect(service.findById("missing", "user-1")).rejects.toBeInstanceOf(NotFoundException);
  });

  it("lists and maps channels for a server", async () => {
    prisma.server.findUnique.mockResolvedValue({
      channels: [
        {
          id: "channel-1",
          name: "general",
          type: ChannelType.TEXT,
          _count: { messages: 2 },
        },
        { id: "channel-2", name: "empty", type: ChannelType.TEXT },
      ],
    });

    await expect(service.findByServer("server-1", "user-1")).resolves.toEqual([
      { id: "channel-1", name: "general", type: ChannelType.TEXT, messageCount: 2 },
      { id: "channel-2", name: "empty", type: ChannelType.TEXT, messageCount: 0 },
    ]);
  });

  it("rejects listing channels for a missing server", async () => {
    prisma.server.findUnique.mockResolvedValue(null);

    await expect(service.findByServer("missing", "user-1")).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("deletes an existing channel and returns its mapped value", async () => {
    prisma.channel.findUnique.mockResolvedValue({
      id: "channel-1",
      name: "general",
      type: ChannelType.TEXT,
      _count: { messages: 4 },
    });
    prisma.channel.delete.mockResolvedValue({ id: "channel-1" });

    await expect(service.delete("channel-1", "user-1")).resolves.toEqual({
      id: "channel-1",
      name: "general",
      type: ChannelType.TEXT,
      messageCount: 4,
    });
    expect(prisma.channel.delete).toHaveBeenCalledWith({ where: { id: "channel-1" } });
  });

  it("rejects deletion of a missing channel", async () => {
    prisma.channel.findUnique.mockResolvedValue(null);

    await expect(service.delete("missing", "user-1")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.channel.delete).not.toHaveBeenCalled();
  });

  it("updates a channel inside a transaction", async () => {
    transaction.channel.findUnique.mockResolvedValue({
      id: "channel-1",
      name: "general",
      type: ChannelType.TEXT,
    });
    transaction.channel.update.mockResolvedValue({
      id: "channel-1",
      name: "announcements",
      type: ChannelType.TEXT,
      _count: { messages: 7 },
    });

    await expect(
      service.update("channel-1", "user-1", {
        name: "announcements",
        serverId: "",
      }),
    ).resolves.toEqual({
      id: "channel-1",
      name: "announcements",
      type: ChannelType.TEXT,
      messageCount: 7,
    });
    expect(transaction.channel.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "channel-1" },
        data: { name: "announcements" },
      }),
    );
  });

  it("rejects updates to a missing channel", async () => {
    transaction.channel.findUnique.mockResolvedValue(null);

    await expect(
      service.update("missing", "user-1", {
        serverId: "",
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(transaction.channel.update).not.toHaveBeenCalled();
  });
});
