import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { getHighestRolePosition } from "utils";

@Injectable()
export class MemberService {
  constructor(private prisma: PrismaService) {}

  async kickMember(serverId: string, targetUserId: string, currentMember: any) {
    return this.prisma.$transaction(async (tx) => {
      const targetMember = await tx.member.findUnique({
        where: {
          userId_serverId: {
            userId: targetUserId,
            serverId,
          },
        },
        include: {
          roles: true,
        },
      });

      if (!targetMember) {
        throw new NotFoundException("Target member not found");
      }

      if (currentMember.userId === targetUserId) {
        throw new ForbiddenException("You cannot kick yourself");
      }

      const currentHighest = getHighestRolePosition(currentMember);
      const targetHighest = getHighestRolePosition(targetMember);

      if (currentHighest <= targetHighest) {
        throw new ForbiddenException("You cannot kick a member with equal or higher role");
      }

      await tx.member.delete({
        where: {
          userId_serverId: {
            userId: targetUserId,
            serverId,
          },
        },
      });

      return { message: "Member kicked successfully" };
    });
  }

  async assignRole(serverId: string, targetUserId: string, roleId: string, currentMember: any) {
    const targetMember = await this.prisma.member.findUnique({
      where: { userId_serverId: { userId: targetUserId, serverId } },
      include: { roles: true },
    });
    if (!targetMember) throw new NotFoundException("Member not found");

    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role || role.serverId !== serverId) throw new NotFoundException("Role not found");

    if (getHighestRolePosition(currentMember) <= role.position) {
      throw new ForbiddenException(
        "Cannot assign a role equal to or higher than your highest role",
      );
    }

    await this.prisma.member.update({
      where: { id: targetMember.id },
      data: { roles: { connect: { id: roleId } } },
    });
    return { success: true };
  }

  async removeRole(serverId: string, targetUserId: string, roleId: string, currentMember: any) {
    const targetMember = await this.prisma.member.findUnique({
      where: { userId_serverId: { userId: targetUserId, serverId } },
      include: { roles: true },
    });
    if (!targetMember) throw new NotFoundException("Member not found");

    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role || role.serverId !== serverId) throw new NotFoundException("Role not found");

    if (getHighestRolePosition(currentMember) <= role.position) {
      throw new ForbiddenException(
        "Cannot remove a role equal to or higher than your highest role",
      );
    }

    await this.prisma.member.update({
      where: { id: targetMember.id },
      data: { roles: { disconnect: { id: roleId } } },
    });
    return { success: true };
  }

  async toggleMute(serverId: string, targetUserId: string, currentMember: any) {
    const targetMember = await this.prisma.member.findUnique({
      where: { userId_serverId: { userId: targetUserId, serverId } },
      include: { roles: true },
    });
    if (!targetMember) throw new NotFoundException("Member not found");

    if (getHighestRolePosition(currentMember) <= getHighestRolePosition(targetMember)) {
      throw new ForbiddenException("Cannot mute a member with equal or higher role");
    }

    const updated = await this.prisma.member.update({
      where: { id: targetMember.id },
      data: { isMuted: !targetMember.isMuted },
    });
    return { isMuted: updated.isMuted };
  }

  async banMember(serverId: string, targetUserId: string, currentMember: any) {
    return this.prisma.$transaction(async (tx) => {
      const targetMember = await tx.member.findUnique({
        where: { userId_serverId: { userId: targetUserId, serverId } },
        include: { roles: true },
      });

      if (targetMember) {
        if (getHighestRolePosition(currentMember) <= getHighestRolePosition(targetMember)) {
          throw new ForbiddenException("Cannot ban a member with equal or higher role");
        }

        await tx.member.delete({
          where: { id: targetMember.id },
        });
      }

      await tx.serverBan.upsert({
        where: { userId_serverId: { userId: targetUserId, serverId } },
        create: { userId: targetUserId, serverId },
        update: {},
      });

      return { success: true };
    });
  }
}
