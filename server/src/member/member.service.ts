import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { NotificationsService } from "src/notifications/notifications.service";
import { PrismaService } from "src/prisma/prisma.service";
import { getHighestRolePosition } from "utils";

@Injectable()
export class MemberService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  /**
   * Adds a user to a community on behalf of a moderator. The new member gets the default
   * "everyone" role, exactly as when joining, and is notified that they were added.
   */
  async addMember(serverId: string, targetUserId: string, currentMember: any) {
    const actorId: string = currentMember.userId;

    const { member, serverName } = await this.prisma.$transaction(async (tx) => {
      const [server, target] = await Promise.all([
        tx.server.findUnique({ where: { id: serverId }, select: { name: true } }),
        tx.user.findUnique({
          where: { id: targetUserId },
          select: { id: true, isActivated: true },
        }),
      ]);
      if (!server) throw new NotFoundException("Server not found");
      if (!target?.isActivated) throw new NotFoundException("User not found");

      const [existingMember, ban, block] = await Promise.all([
        tx.member.findUnique({
          where: { userId_serverId: { userId: targetUserId, serverId } },
          select: { id: true },
        }),
        tx.serverBan.findUnique({
          where: { userId_serverId: { userId: targetUserId, serverId } },
          select: { id: true },
        }),
        tx.friendship.findFirst({
          where: {
            status: "BLOCKED",
            OR: [
              { requesterId: actorId, receiverId: targetUserId },
              { requesterId: targetUserId, receiverId: actorId },
            ],
          },
          select: { id: true },
        }),
      ]);
      if (existingMember) throw new ConflictException("This user is already a member");
      if (ban) throw new ForbiddenException("This user is banned from this community");
      // Same message either way, so it does not reveal who blocked whom.
      if (block) throw new ForbiddenException("You can't add this user");

      const everyoneRole = await tx.role.findFirst({
        where: { serverId, name: "everyone" },
        select: { id: true },
      });

      try {
        const member = await tx.member.create({
          data: {
            userId: targetUserId,
            serverId,
            roles: everyoneRole ? { connect: [{ id: everyoneRole.id }] } : undefined,
          },
          select: {
            id: true,
            joinedAt: true,
            user: { select: { id: true, username: true, avatar: true } },
          },
        });
        return { member, serverName: server.name };
      } catch (error) {
        // Two moderators adding the same person at once.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          throw new ConflictException("This user is already a member");
        }
        throw error;
      }
    });

    await this.notifications.createNotification({
      recipientId: targetUserId,
      issuerId: actorId,
      type: "GUILD_INVITE",
      content: serverName,
    });

    return member;
  }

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
