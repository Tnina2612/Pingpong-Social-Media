import { ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { MemberService } from "./member.service";

describe("MemberService", () => {
  const transaction = {
    member: { findUnique: jest.fn(), delete: jest.fn(), create: jest.fn() },
    serverBan: { upsert: jest.fn(), findUnique: jest.fn() },
    server: { findUnique: jest.fn() },
    user: { findUnique: jest.fn() },
    friendship: { findFirst: jest.fn() },
    role: { findFirst: jest.fn() },
  };
  const notifications = { createNotification: jest.fn() };
  const prisma = {
    member: { findUnique: jest.fn(), update: jest.fn() },
    role: { findUnique: jest.fn() },
    $transaction: jest.fn((callback: (client: typeof transaction) => unknown) =>
      callback(transaction),
    ),
  };
  let service: MemberService;

  const currentMember = { userId: "admin-1", roles: [{ position: 10 }] };
  const targetMember = {
    id: "member-2",
    userId: "user-2",
    isMuted: false,
    roles: [{ position: 2 }],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MemberService(prisma as never, notifications as never);
  });

  it("rejects kicking a missing member", async () => {
    transaction.member.findUnique.mockResolvedValue(null);

    await expect(service.kickMember("server-1", "user-2", currentMember)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("rejects kicking yourself", async () => {
    transaction.member.findUnique.mockResolvedValue({ ...targetMember, userId: "admin-1" });

    await expect(service.kickMember("server-1", "admin-1", currentMember)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("rejects kicking a member with an equal or higher role", async () => {
    transaction.member.findUnique.mockResolvedValue({ ...targetMember, roles: [{ position: 10 }] });

    await expect(service.kickMember("server-1", "user-2", currentMember)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("kicks a lower-ranked member transactionally", async () => {
    transaction.member.findUnique.mockResolvedValue(targetMember);

    await expect(service.kickMember("server-1", "user-2", currentMember)).resolves.toEqual({
      message: "Member kicked successfully",
    });
    expect(transaction.member.delete).toHaveBeenCalledWith({
      where: { userId_serverId: { userId: "user-2", serverId: "server-1" } },
    });
  });

  it("rejects assigning a role to a missing member", async () => {
    prisma.member.findUnique.mockResolvedValue(null);

    await expect(
      service.assignRole("server-1", "user-2", "role-1", currentMember),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects assigning a missing or cross-server role", async () => {
    prisma.member.findUnique.mockResolvedValue(targetMember);
    prisma.role.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "role-1", serverId: "server-2", position: 1 });

    await expect(
      service.assignRole("server-1", "user-2", "missing", currentMember),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.assignRole("server-1", "user-2", "role-1", currentMember),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects assigning a role at or above the operator's rank", async () => {
    prisma.member.findUnique.mockResolvedValue(targetMember);
    prisma.role.findUnique.mockResolvedValue({ id: "role-1", serverId: "server-1", position: 10 });

    await expect(
      service.assignRole("server-1", "user-2", "role-1", currentMember),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("assigns a lower-ranked role", async () => {
    prisma.member.findUnique.mockResolvedValue(targetMember);
    prisma.role.findUnique.mockResolvedValue({ id: "role-1", serverId: "server-1", position: 3 });
    prisma.member.update.mockResolvedValue(targetMember);

    await expect(
      service.assignRole("server-1", "user-2", "role-1", currentMember),
    ).resolves.toEqual({ success: true });
    expect(prisma.member.update).toHaveBeenCalledWith({
      where: { id: "member-2" },
      data: { roles: { connect: { id: "role-1" } } },
    });
  });

  it("rejects removing a role from a missing member", async () => {
    prisma.member.findUnique.mockResolvedValue(null);

    await expect(
      service.removeRole("server-1", "user-2", "role-1", currentMember),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects removing a missing, cross-server, or too-high role", async () => {
    prisma.member.findUnique.mockResolvedValue(targetMember);
    prisma.role.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "role-1", serverId: "server-2", position: 1 })
      .mockResolvedValueOnce({ id: "role-1", serverId: "server-1", position: 10 });

    await expect(
      service.removeRole("server-1", "user-2", "missing", currentMember),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.removeRole("server-1", "user-2", "role-1", currentMember),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.removeRole("server-1", "user-2", "role-1", currentMember),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("removes a lower-ranked role", async () => {
    prisma.member.findUnique.mockResolvedValue(targetMember);
    prisma.role.findUnique.mockResolvedValue({ id: "role-1", serverId: "server-1", position: 3 });
    prisma.member.update.mockResolvedValue(targetMember);

    await expect(
      service.removeRole("server-1", "user-2", "role-1", currentMember),
    ).resolves.toEqual({ success: true });
    expect(prisma.member.update).toHaveBeenCalledWith({
      where: { id: "member-2" },
      data: { roles: { disconnect: { id: "role-1" } } },
    });
  });

  it("rejects muting a missing or equally-ranked member", async () => {
    prisma.member.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...targetMember, roles: [{ position: 10 }] });

    await expect(service.toggleMute("server-1", "missing", currentMember)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.toggleMute("server-1", "user-2", currentMember)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("toggles mute for a lower-ranked member", async () => {
    prisma.member.findUnique.mockResolvedValue(targetMember);
    prisma.member.update.mockResolvedValue({ ...targetMember, isMuted: true });

    await expect(service.toggleMute("server-1", "user-2", currentMember)).resolves.toEqual({
      isMuted: true,
    });
    expect(prisma.member.update).toHaveBeenCalledWith({
      where: { id: "member-2" },
      data: { isMuted: true },
    });
  });

  it("rejects banning an equal or higher-ranked current member", async () => {
    transaction.member.findUnique.mockResolvedValue({
      ...targetMember,
      roles: [{ position: 10 }],
    });

    await expect(service.banMember("server-1", "user-2", currentMember)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(transaction.serverBan.upsert).not.toHaveBeenCalled();
  });

  it("removes and bans a lower-ranked current member", async () => {
    transaction.member.findUnique.mockResolvedValue(targetMember);

    await expect(service.banMember("server-1", "user-2", currentMember)).resolves.toEqual({
      success: true,
    });
    expect(transaction.member.delete).toHaveBeenCalledWith({ where: { id: "member-2" } });
    expect(transaction.serverBan.upsert).toHaveBeenCalledWith({
      where: { userId_serverId: { userId: "user-2", serverId: "server-1" } },
      create: { userId: "user-2", serverId: "server-1" },
      update: {},
    });
  });

  it("records a ban even when the target is not currently a member", async () => {
    transaction.member.findUnique.mockResolvedValue(null);

    await expect(service.banMember("server-1", "user-2", currentMember)).resolves.toEqual({
      success: true,
    });
    expect(transaction.member.delete).not.toHaveBeenCalled();
    expect(transaction.serverBan.upsert).toHaveBeenCalled();
  });

  describe("addMember", () => {
    const addedMember = {
      id: "member-new",
      joinedAt: new Date(),
      user: { id: "user-2", username: "two", avatar: null },
    };

    beforeEach(() => {
      transaction.server.findUnique.mockResolvedValue({ name: "Book Club" });
      transaction.user.findUnique.mockResolvedValue({ id: "user-2", isActivated: true });
      transaction.member.findUnique.mockResolvedValue(null);
      transaction.serverBan.findUnique.mockResolvedValue(null);
      transaction.friendship.findFirst.mockResolvedValue(null);
      transaction.role.findFirst.mockResolvedValue({ id: "role-everyone" });
      transaction.member.create.mockResolvedValue(addedMember);
    });

    it("adds the user with the default role and notifies them", async () => {
      await expect(service.addMember("server-1", "user-2", currentMember)).resolves.toBe(
        addedMember,
      );

      expect(transaction.member.create.mock.calls[0][0].data).toEqual({
        userId: "user-2",
        serverId: "server-1",
        roles: { connect: [{ id: "role-everyone" }] },
      });
      expect(notifications.createNotification).toHaveBeenCalledWith({
        recipientId: "user-2",
        issuerId: "admin-1",
        type: "GUILD_INVITE",
        content: "Book Club",
      });
    });

    it.each([
      [
        "a missing server",
        () => transaction.server.findUnique.mockResolvedValue(null),
        NotFoundException,
      ],
      [
        "a missing user",
        () => transaction.user.findUnique.mockResolvedValue(null),
        NotFoundException,
      ],
      [
        "an unactivated account",
        () => transaction.user.findUnique.mockResolvedValue({ id: "user-2", isActivated: false }),
        NotFoundException,
      ],
      [
        "an existing member",
        () => transaction.member.findUnique.mockResolvedValue({ id: "member-2" }),
        ConflictException,
      ],
      [
        "a banned user",
        () => transaction.serverBan.findUnique.mockResolvedValue({ id: "ban-1" }),
        ForbiddenException,
      ],
      [
        "a user with a block between them and the moderator",
        () => transaction.friendship.findFirst.mockResolvedValue({ id: "block-1" }),
        ForbiddenException,
      ],
    ])("refuses %s", async (_label, arrange, error) => {
      arrange();

      await expect(service.addMember("server-1", "user-2", currentMember)).rejects.toBeInstanceOf(
        error,
      );
      expect(transaction.member.create).not.toHaveBeenCalled();
      expect(notifications.createNotification).not.toHaveBeenCalled();
    });

    it("reports a concurrent add as a conflict", async () => {
      transaction.member.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
          code: "P2002",
          clientVersion: "test",
        }),
      );

      await expect(service.addMember("server-1", "user-2", currentMember)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });
});
