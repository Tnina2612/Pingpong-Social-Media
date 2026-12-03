import { ForbiddenException } from "@nestjs/common";
import { ServerService } from "./server.service";

describe("ServerService.findMembers", () => {
  const prisma = { member: { findUnique: jest.fn(), findMany: jest.fn() } };
  let service: ServerService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ServerService(prisma as never, {} as never);
  });

  it("rejects users who are not members of the server", async () => {
    prisma.member.findUnique.mockResolvedValue(null);

    await expect(service.findMembers("server-1", "outsider")).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.member.findMany).not.toHaveBeenCalled();
  });

  it("lists members and flags the server owner", async () => {
    prisma.member.findUnique.mockResolvedValue({ id: "member-1" });
    prisma.member.findMany.mockResolvedValue([
      {
        id: "member-1",
        nickname: null,
        joinedAt: new Date("2026-01-01"),
        user: { id: "owner", username: "owner", avatar: null },
        roles: [],
        server: { ownerId: "owner" },
      },
      {
        id: "member-2",
        nickname: "Bee",
        joinedAt: new Date("2026-01-02"),
        user: { id: "user-2", username: "blake", avatar: null },
        roles: [{ id: "role-1", name: "Moderator", color: "#3525cd" }],
        server: { ownerId: "owner" },
      },
    ]);

    const members = await service.findMembers("server-1", "owner");

    expect(prisma.member.findUnique).toHaveBeenCalledWith({
      where: { userId_serverId: { userId: "owner", serverId: "server-1" } },
      select: { id: true },
    });
    expect(members.map((member) => [member.user.username, member.isOwner])).toEqual([
      ["owner", true],
      ["blake", false],
    ]);
    expect(members[1]).not.toHaveProperty("server");
  });
});
