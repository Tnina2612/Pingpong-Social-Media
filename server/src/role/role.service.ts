import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateRoleDto, UpdateRoleDto } from "./dto";

@Injectable()
export class RoleService {
  constructor(private readonly prisma: PrismaService) {}

  async create(serverId: string, dto: CreateRoleDto) {
    const existing = await this.prisma.role.findFirst({
      where: { serverId, name: dto.name },
    });
    if (existing) throw new BadRequestException("Role name already exists");

    return this.prisma.role.create({
      data: {
        serverId,
        name: dto.name,
        color: dto.color,
        permissions: dto.permissions,
        position: dto.position ?? 0,
      },
    });
  }

  async findAll(serverId: string) {
    return this.prisma.role.findMany({
      where: { serverId },
      orderBy: { createdAt: "asc" },
    });
  }

  async update(serverId: string, roleId: string, dto: UpdateRoleDto) {
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role || role.serverId !== serverId) throw new NotFoundException("Role not found");
    if (role.name === "administrator" || role.name === "everyone") {
      throw new ForbiddenException("Cannot modify default roles");
    }

    if (dto.name && dto.name !== role.name) {
      const existing = await this.prisma.role.findFirst({
        where: { serverId, name: dto.name },
      });
      if (existing) throw new BadRequestException("Role name already exists");
    }

    return this.prisma.role.update({
      where: { id: roleId },
      data: dto,
    });
  }

  async remove(serverId: string, roleId: string) {
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role || role.serverId !== serverId) throw new NotFoundException("Role not found");
    if (role.name === "administrator" || role.name === "everyone") {
      throw new ForbiddenException("Cannot delete default roles");
    }

    await this.prisma.role.delete({ where: { id: roleId } });
    return { success: true };
  }
}
