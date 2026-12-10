import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { NotificationsService } from "src/notifications/notifications.service";
import { PrismaService } from "src/prisma/prisma.service";

/** Public fields shown for a person in friend and request lists. */
const FRIEND_SUMMARY_SELECT = { id: true, username: true, avatar: true, bio: true } as const;

@Injectable()
export class FriendshipsService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async sendRequest(requesterId: string, receiverId: string) {
    if (requesterId === receiverId) {
      throw new BadRequestException("You cannot send a friend request to yourself.");
    }

    const receiver = await this.prisma.user.findUnique({ where: { id: receiverId } });
    if (!receiver) {
      throw new NotFoundException("User not found.");
    }

    // Check existing friendship in either direction
    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId, receiverId },
          { requesterId: receiverId, receiverId: requesterId },
        ],
      },
    });

    if (existing) {
      if (existing.status === "ACCEPTED") {
        throw new BadRequestException("You are already friends.");
      }
      if (existing.status === "BLOCKED") {
        throw new BadRequestException("Cannot send friend request.");
      }
      if (existing.status === "PENDING") {
        if (existing.requesterId === requesterId) {
          throw new BadRequestException("Friend request already sent.");
        } else {
          // They already sent you a request, you can just accept it
          throw new BadRequestException(
            "This user has already sent you a friend request. Please accept it.",
          );
        }
      }
    }

    const friendship = await this.prisma.friendship.create({
      data: {
        requesterId,
        receiverId,
        status: "PENDING",
      },
    });

    await this.notifications.createNotification({
      recipientId: receiverId,
      issuerId: requesterId,
      type: "FRIEND_REQUEST",
    });

    return friendship;
  }

  async acceptRequest(userId: string, requesterId: string) {
    const existing = await this.prisma.friendship.findUnique({
      where: {
        requesterId_receiverId: {
          requesterId,
          receiverId: userId,
        },
      },
    });

    if (!existing || existing.status !== "PENDING") {
      throw new NotFoundException("Friend request not found.");
    }

    const updated = await this.prisma.friendship.update({
      where: { id: existing.id },
      data: { status: "ACCEPTED" },
    });

    await this.notifications.createNotification({
      recipientId: requesterId,
      issuerId: userId,
      type: "FRIEND_ACCEPT",
    });

    return updated;
  }

  async rejectRequest(userId: string, requesterId: string) {
    const existing = await this.prisma.friendship.findUnique({
      where: {
        requesterId_receiverId: {
          requesterId,
          receiverId: userId,
        },
      },
    });

    if (!existing || existing.status !== "PENDING") {
      throw new NotFoundException("Friend request not found.");
    }

    return this.prisma.friendship.delete({
      where: { id: existing.id },
    });
  }

  async removeFriend(userId: string, targetUserId: string) {
    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: userId, receiverId: targetUserId },
          { requesterId: targetUserId, receiverId: userId },
        ],
        status: "ACCEPTED",
      },
    });

    if (!existing) {
      throw new NotFoundException("Friendship not found.");
    }

    return this.prisma.friendship.delete({
      where: { id: existing.id },
    });
  }

  async blockUser(userId: string, targetUserId: string) {
    if (userId === targetUserId) {
      throw new BadRequestException("You cannot block yourself.");
    }

    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: userId, receiverId: targetUserId },
          { requesterId: targetUserId, receiverId: userId },
        ],
      },
    });

    if (existing) {
      // If it exists, update it so requester is userId, receiver is targetUserId, and status is BLOCKED
      // Because requesterId_receiverId is a unique composite key, we must be careful with updates
      if (existing.requesterId === userId) {
        return this.prisma.friendship.update({
          where: { id: existing.id },
          data: { status: "BLOCKED" },
        });
      } else {
        // We have to swap the requester/receiver if we didn't initiate it,
        // but Prisma can't easily swap keys in one update if it violates constraints,
        // though it's safe if we delete and recreate.
        await this.prisma.friendship.delete({ where: { id: existing.id } });
      }
    }

    return this.prisma.friendship.create({
      data: {
        requesterId: userId,
        receiverId: targetUserId,
        status: "BLOCKED",
      },
    });
  }

  /** Withdraws a friend request the user sent that has not been answered yet. */
  async cancelRequest(userId: string, receiverId: string) {
    const existing = await this.prisma.friendship.findUnique({
      where: {
        requesterId_receiverId: {
          requesterId: userId,
          receiverId,
        },
      },
    });

    if (!existing || existing.status !== "PENDING") {
      throw new NotFoundException("Friend request not found.");
    }

    return this.prisma.friendship.delete({
      where: { id: existing.id },
    });
  }

  async unblockUser(userId: string, targetUserId: string) {
    const existing = await this.prisma.friendship.findUnique({
      where: {
        requesterId_receiverId: {
          requesterId: userId,
          receiverId: targetUserId,
        },
      },
    });

    if (!existing || existing.status !== "BLOCKED") {
      throw new NotFoundException("Blocked user not found.");
    }

    return this.prisma.friendship.delete({
      where: { id: existing.id },
    });
  }

  async listFriends(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        OR: [{ requesterId: userId }, { receiverId: userId }],
        status: "ACCEPTED",
      },
      include: {
        requester: { select: FRIEND_SUMMARY_SELECT },
        receiver: { select: FRIEND_SUMMARY_SELECT },
      },
      orderBy: { createdAt: "desc" },
    });

    return friendships.map((f) => (f.requesterId === userId ? f.receiver : f.requester));
  }

  async listIncomingRequests(userId: string) {
    const requests = await this.prisma.friendship.findMany({
      where: {
        receiverId: userId,
        status: "PENDING",
      },
      include: {
        requester: { select: FRIEND_SUMMARY_SELECT },
      },
      orderBy: { createdAt: "desc" },
    });

    return requests.map((req) => ({ ...req.requester, requestedAt: req.createdAt }));
  }

  async listOutgoingRequests(userId: string) {
    const requests = await this.prisma.friendship.findMany({
      where: {
        requesterId: userId,
        status: "PENDING",
      },
      include: {
        receiver: { select: FRIEND_SUMMARY_SELECT },
      },
      orderBy: { createdAt: "desc" },
    });

    return requests.map((req) => ({ ...req.receiver, requestedAt: req.createdAt }));
  }

  /** Users this user has blocked (blocks are stored with the blocker as requester). */
  async listBlockedUsers(userId: string) {
    const blocks = await this.prisma.friendship.findMany({
      where: {
        requesterId: userId,
        status: "BLOCKED",
      },
      include: {
        receiver: { select: FRIEND_SUMMARY_SELECT },
      },
      orderBy: { createdAt: "desc" },
    });

    return blocks.map((block) => block.receiver);
  }
}
