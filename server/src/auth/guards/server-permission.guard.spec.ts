import { ServerPermission } from "@libs/common/enums";
import { ForbiddenException } from "@nestjs/common";
import { ServerPermissionGuard } from "./server-permission.guard";

describe("ServerPermissionGuard", () => {
  const prisma = { member: { findUnique: jest.fn() } };
  const reflector = { getAllAndOverride: jest.fn() };
  const guard = new ServerPermissionGuard(reflector as never, prisma as never);

  const contextFor = (request: Record<string, unknown>) =>
    ({
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => request }),
    }) as never;

  const memberWith = (permissions: number) => ({
    id: "member-1",
    userId: "user-1",
    roles: [{ position: 1, permissions }],
  });

  beforeEach(() => {
    jest.clearAllMocks();
    reflector.getAllAndOverride.mockReturnValue([ServerPermission.KICK_MEMBERS]);
  });

  it("exposes the acting member for administrators, who bypass permission checks", async () => {
    const member = memberWith(ServerPermission.ADMINISTRATOR);
    prisma.member.findUnique.mockResolvedValue(member);
    const request: Record<string, unknown> = {
      user: { id: "user-1" },
      params: { serverId: "server-1" },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.member).toBe(member);
  });

  it("exposes the acting member when they hold the required permission", async () => {
    const member = memberWith(ServerPermission.KICK_MEMBERS);
    prisma.member.findUnique.mockResolvedValue(member);
    const request: Record<string, unknown> = {
      user: { id: "user-1" },
      params: { serverId: "server-1" },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.member).toBe(member);
  });

  it("rejects members without the required permission", async () => {
    prisma.member.findUnique.mockResolvedValue(memberWith(ServerPermission.SEND_MESSAGES));

    await expect(
      guard.canActivate(contextFor({ user: { id: "user-1" }, params: { serverId: "server-1" } })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
