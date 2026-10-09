import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { RoleService } from "./role.service";

describe("RoleService", () => {
  const prisma = {
    role: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  let service: RoleService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RoleService(prisma as never);
  });

  it("rejects a duplicate role name", async () => {
    prisma.role.findFirst.mockResolvedValue({ id: "role-existing" });

    await expect(
      service.create("server-1", { name: "moderator", color: "#fff", permissions: 4 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.role.create).not.toHaveBeenCalled();
  });

  it("creates a role with a default position", async () => {
    prisma.role.findFirst.mockResolvedValue(null);
    prisma.role.create.mockResolvedValue({ id: "role-1" });

    await service.create("server-1", { name: "moderator", color: "#fff", permissions: 4 });

    expect(prisma.role.create).toHaveBeenCalledWith({
      data: {
        serverId: "server-1",
        name: "moderator",
        color: "#fff",
        permissions: 4,
        position: 0,
      },
    });
  });

  it("preserves an explicit role position", async () => {
    prisma.role.findFirst.mockResolvedValue(null);
    prisma.role.create.mockResolvedValue({ id: "role-1" });

    await service.create("server-1", {
      name: "moderator",
      color: "#fff",
      permissions: 4,
      position: 8,
    });

    expect(prisma.role.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ position: 8 }) }),
    );
  });

  it("lists roles in creation order", async () => {
    prisma.role.findMany.mockResolvedValue([{ id: "role-1" }]);

    await expect(service.findAll("server-1")).resolves.toEqual([{ id: "role-1" }]);
    expect(prisma.role.findMany).toHaveBeenCalledWith({
      where: { serverId: "server-1" },
      orderBy: { createdAt: "asc" },
    });
  });

  it("rejects updating a missing or cross-server role", async () => {
    prisma.role.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "role-1", serverId: "server-2", name: "member" });

    await expect(service.update("server-1", "missing", {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.update("server-1", "role-1", {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it.each([
    "administrator",
    "everyone",
  ])("protects the %s default role from updates", async (name) => {
    prisma.role.findUnique.mockResolvedValue({ id: "role-1", serverId: "server-1", name });

    await expect(service.update("server-1", "role-1", { color: "#000" })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("rejects renaming a role to an existing name", async () => {
    prisma.role.findUnique.mockResolvedValue({
      id: "role-1",
      serverId: "server-1",
      name: "member",
    });
    prisma.role.findFirst.mockResolvedValue({ id: "role-2" });

    await expect(
      service.update("server-1", "role-1", { name: "moderator" }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("updates a non-default role without checking an unchanged name", async () => {
    const updated = { id: "role-1", name: "member", color: "#000" };
    prisma.role.findUnique.mockResolvedValue({
      id: "role-1",
      serverId: "server-1",
      name: "member",
    });
    prisma.role.update.mockResolvedValue(updated);

    await expect(
      service.update("server-1", "role-1", { name: "member", color: "#000" }),
    ).resolves.toBe(updated);
    expect(prisma.role.findFirst).not.toHaveBeenCalled();
    expect(prisma.role.update).toHaveBeenCalledWith({
      where: { id: "role-1" },
      data: { name: "member", color: "#000" },
    });
  });

  it("rejects deleting a missing or cross-server role", async () => {
    prisma.role.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "role-1", serverId: "server-2", name: "member" });

    await expect(service.remove("server-1", "missing")).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove("server-1", "role-1")).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each([
    "administrator",
    "everyone",
  ])("protects the %s default role from deletion", async (name) => {
    prisma.role.findUnique.mockResolvedValue({ id: "role-1", serverId: "server-1", name });

    await expect(service.remove("server-1", "role-1")).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.role.delete).not.toHaveBeenCalled();
  });

  it("deletes a custom role", async () => {
    prisma.role.findUnique.mockResolvedValue({
      id: "role-1",
      serverId: "server-1",
      name: "moderator",
    });
    prisma.role.delete.mockResolvedValue({ id: "role-1" });

    await expect(service.remove("server-1", "role-1")).resolves.toEqual({ success: true });
    expect(prisma.role.delete).toHaveBeenCalledWith({ where: { id: "role-1" } });
  });
});
