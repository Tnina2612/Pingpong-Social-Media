import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { AttachmentStatus, AttachmentType, Prisma } from "@prisma/client";
import Redis from "ioredis";
import { CloudinaryService } from "../cloudinary/cloudinary.service";
import { withPostEngagement } from "../posts/post-engagement";
import { PrismaService } from "../prisma/prisma.service";
import { getSentryTraceFields } from "../redis/sentry-trace";
import type { UpdateUserDto } from "./dto";

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @Inject("REDIS") private redis: Redis,
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  private getResourceType(type: AttachmentType): "image" | "video" | "raw" {
    if (type === AttachmentType.FILE) return "raw";
    if (type === AttachmentType.VIDEO || type === AttachmentType.AUDIO) return "video";
    return "image";
  }

  /**
   * Returns the attachment behind an avatar the user uploaded through Pingpong, or null for
   * external URLs (e.g. a Google profile photo) and files still referenced elsewhere. The
   * avatar field also accepts any URL, so another user or community may point at the same
   * file; it is only safe to delete when nothing else uses it.
   */
  private async findOwnedAvatarAttachment(avatarUrl: string | null | undefined, userId: string) {
    if (!avatarUrl) return null;

    const [attachment, otherUsers, servers] = await Promise.all([
      this.prisma.attachment.findFirst({
        where: {
          url: avatarUrl,
          status: AttachmentStatus.USED,
          postId: null,
          messageId: null,
          channelId: null,
        },
        select: { id: true, publicId: true, type: true },
      }),
      this.prisma.user.count({ where: { avatar: avatarUrl, id: { not: userId } } }),
      this.prisma.server.count({ where: { iconUrl: avatarUrl } }),
    ]);

    return attachment && otherUsers === 0 && servers === 0 ? attachment : null;
  }

  async deleteMe(userId: string, confirmation: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        ownedServers: {
          select: {
            id: true,
            iconUrl: true,
            members: {
              where: { userId: { not: userId } },
              orderBy: { joinedAt: "asc" },
              take: 1,
              select: { id: true, userId: true },
            },
          },
        },
        sentRequests: {
          where: { status: "ACCEPTED" },
          select: { receiverId: true },
        },
        receivedRequests: {
          where: { status: "ACCEPTED" },
          select: { requesterId: true },
        },
      },
    });

    if (!user) throw new NotFoundException("User not found");

    const expectedConfirmation = `DELETE @${user.username}`;
    if (confirmation.trim() !== expectedConfirmation) {
      throw new BadRequestException(`Type "${expectedConfirmation}" to confirm account deletion`);
    }

    const serversToDelete = user.ownedServers.filter((server) => server.members.length === 0);
    const serverIdsToDelete = serversToDelete.map((server) => server.id);
    const iconUrls = serversToDelete
      .map((server) => server.iconUrl)
      .filter((url): url is string => Boolean(url));

    const attachmentFilters: Prisma.AttachmentWhereInput[] = [
      { post: { authorId: userId } },
      { message: { sender: { userId } } },
    ];
    if (serverIdsToDelete.length > 0) {
      attachmentFilters.push({ message: { channel: { serverId: { in: serverIdsToDelete } } } });
      attachmentFilters.push({ channel: { serverId: { in: serverIdsToDelete } } });
    }
    if (iconUrls.length > 0) {
      attachmentFilters.push({ url: { in: iconUrls } });
    }

    const avatarAttachment = await this.findOwnedAvatarAttachment(user.avatar, userId);
    if (avatarAttachment) {
      attachmentFilters.push({ id: avatarAttachment.id });
    }

    const attachments = await this.prisma.attachment.findMany({
      where: { OR: attachmentFilters },
      select: { id: true, publicId: true, type: true },
    });

    await this.prisma.$transaction(async (transaction) => {
      for (const server of user.ownedServers) {
        const successor = server.members[0];
        if (!successor) {
          await transaction.server.delete({ where: { id: server.id } });
          continue;
        }

        await transaction.server.update({
          where: { id: server.id },
          data: { ownerId: successor.userId },
        });

        const administratorRole = await transaction.role.findFirst({
          where: { serverId: server.id, name: "administrator" },
          select: { id: true },
        });
        if (administratorRole) {
          await transaction.member.update({
            where: { id: successor.id },
            data: { roles: { connect: { id: administratorRole.id } } },
          });
        }
      }

      if (attachments.length > 0) {
        await transaction.attachment.deleteMany({
          where: { id: { in: attachments.map((attachment) => attachment.id) } },
        });
      }

      await transaction.message.deleteMany({ where: { sender: { userId } } });
      await transaction.member.deleteMany({ where: { userId } });
      await transaction.user.delete({ where: { id: userId } });
    });

    const cloudinaryResults = await Promise.allSettled(
      attachments.map((attachment) =>
        this.cloudinary.deleteFile(attachment.publicId, this.getResourceType(attachment.type)),
      ),
    );
    const failedMediaDeletes = cloudinaryResults.filter((result) => result.status === "rejected");
    if (failedMediaDeletes.length > 0) {
      this.logger.warn(
        `Account ${userId} was deleted, but ${failedMediaDeletes.length} media asset(s) could not be removed from Cloudinary`,
      );
    }

    const friendIds = [
      ...user.sentRequests.map((request) => request.receiverId),
      ...user.receivedRequests.map((request) => request.requesterId),
    ];
    try {
      const redisPipeline = this.redis.pipeline();
      for (const key of [
        `email:otp:${user.email}`,
        `otp:verify:${user.email}`,
        `otp:resend:${user.email}`,
        `reset:otp:${user.email}`,
        `reset:attempt:${user.email}`,
        `reset:resend:${user.email}`,
        `feed:${userId}:v1`,
        ...friendIds.map((friendId) => `feed:${friendId}:v1`),
      ]) {
        redisPipeline.del(key);
      }
      await redisPipeline.exec();
    } catch (error) {
      this.logger.warn(`Account ${userId} was deleted, but related Redis keys were not cleared`);
    }

    return { message: "Account deleted successfully" };
  }

  async triggerVectorInitialization(userId: string, requestedTopics: string[]) {
    // Duplicates or blank entries must not count toward the minimum or reach the feed.
    const topics = [...new Set(requestedTopics.map((topic) => topic.trim()).filter(Boolean))];
    if (topics.length < 3) {
      throw new BadRequestException("At least 3 topics must be chosen");
    }

    // Store selected categories on user profile for fallback recommendations
    await this.prisma.user.update({
      where: { id: userId },
      data: { selectedCategories: topics },
    });

    const event = {
      type: "INIT_USER_VECTOR",
      data: JSON.stringify({
        userId,
        topics,
      }),
    };

    // Push event to Redis Stream
    await this.redis.xadd(
      "ml-stream", // stream name
      "*", // auto ID
      "type",
      event.type,
      "data",
      event.data,
      ...getSentryTraceFields(),
    );

    console.log(`[Redis] INIT_USER_VECTOR event queued for user ${userId}`);
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        bio: true,
        createdAt: true,
        selectedCategories: true,
        _count: {
          select: {
            posts: true,
            memberships: true,
            sentRequests: { where: { status: "ACCEPTED" } },
            receivedRequests: { where: { status: "ACCEPTED" } },
          },
        },
      },
    });

    if (!user) {
      throw new BadRequestException("User not found");
    }

    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: "ACCEPTED",
        OR: [{ requesterId: userId }, { receiverId: userId }],
      },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        requester: { select: { id: true, username: true, avatar: true, bio: true } },
        receiver: { select: { id: true, username: true, avatar: true, bio: true } },
      },
    });

    const totalFriends = user._count.sentRequests + user._count.receivedRequests;
    const topCollaborators = friendships.map((friendship) =>
      friendship.requester.id === userId ? friendship.receiver : friendship.requester,
    );

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      bio: user.bio,
      createdAt: user.createdAt,
      selectedCategories: user.selectedCategories,
      stats: {
        postCount: user._count.posts,
        friendCount: totalFriends,
        // Owners are also members of their servers, so memberships already include them.
        communityCount: user._count.memberships,
      },
      topCollaborators,
    };
  }

  async getMyPosts(userId: string) {
    const authoredPosts = await this.prisma.post.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, username: true, avatar: true } },
        attachments: true,
      },
    });
    const posts = await withPostEngagement(this.prisma, authoredPosts, userId);

    return posts.map((post) => ({
      id: post.id,
      content: post.content,
      attachments: post.attachments,
      createdAt: post.createdAt,
      author: post.author,
      isLiked: post.isLiked ?? false,
      stats: {
        likeCount: post._count.likes,
        commentCount: post._count.comments,
      },
    }));
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    const { avatarAttachmentId, ...data } = dto;
    if (data.username) {
      const existing = await this.prisma.user.findUnique({
        where: { username: data.username },
      });
      if (existing && existing.id !== userId) {
        throw new BadRequestException("Username is already taken");
      }
    }

    const { updatedUser, previousAvatar } = await this.prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({
        where: { id: userId },
        select: { avatar: true },
      });
      if (!current) throw new NotFoundException("User not found");

      const changes: Prisma.UserUpdateInput = { ...data };
      if (avatarAttachmentId) {
        // Same claim flow as community icons: the upload must still be an unused image.
        const attachment = await tx.attachment.findUnique({ where: { id: avatarAttachmentId } });
        if (!attachment || attachment.status !== AttachmentStatus.TEMP) {
          throw new BadRequestException(
            "Avatar upload expired or is invalid. Choose the image again.",
          );
        }
        if (attachment.type !== AttachmentType.IMAGE) {
          throw new BadRequestException("Avatar must be an image");
        }
        await tx.attachment.update({
          where: { id: attachment.id },
          data: { status: AttachmentStatus.USED },
        });
        changes.avatar = attachment.url;
      }

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: changes,
        select: {
          id: true,
          username: true,
          email: true,
          avatar: true,
          bio: true,
        },
      });

      return { updatedUser, previousAvatar: current.avatar };
    });

    if (previousAvatar && previousAvatar !== updatedUser.avatar) {
      await this.removeReplacedAvatar(previousAvatar, userId);
    }

    return updatedUser;
  }

  /** Best effort: a stale file must not fail a profile update that already succeeded. */
  private async removeReplacedAvatar(avatarUrl: string, userId: string) {
    try {
      const attachment = await this.findOwnedAvatarAttachment(avatarUrl, userId);
      if (!attachment) return;
      await this.cloudinary.deleteFile(attachment.publicId, this.getResourceType(attachment.type));
      await this.prisma.attachment.delete({ where: { id: attachment.id } });
    } catch (error) {
      this.logger.warn(`Could not remove replaced avatar for user ${userId}: ${error}`);
    }
  }

  async getUserById(id: string, viewerId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        avatar: true,
        bio: true,
        createdAt: true,
        selectedCategories: true,
        memberships: {
          select: {
            server: {
              select: {
                id: true,
                name: true,
                iconUrl: true,
                _count: { select: { members: true } },
              },
            },
          },
        },
        ownedServers: {
          select: {
            id: true,
            name: true,
            iconUrl: true,
            _count: { select: { members: true } },
          },
        },
        _count: {
          select: {
            posts: { where: { status: "PUBLISHED" } },
            sentRequests: { where: { status: "ACCEPTED" } },
            receivedRequests: { where: { status: "ACCEPTED" } },
          },
        },
      },
    });

    if (!user) {
      throw new BadRequestException("User not found");
    }

    const [targetFriendships, viewerFriendships, relationship, viewerCommunities] =
      await Promise.all([
        this.prisma.friendship.findMany({
          where: {
            status: "ACCEPTED",
            OR: [{ requesterId: id }, { receiverId: id }],
          },
          orderBy: { createdAt: "desc" },
          select: {
            requesterId: true,
            requester: { select: { id: true, username: true, avatar: true, bio: true } },
            receiver: { select: { id: true, username: true, avatar: true, bio: true } },
          },
        }),
        this.prisma.friendship.findMany({
          where: {
            status: "ACCEPTED",
            OR: [{ requesterId: viewerId }, { receiverId: viewerId }],
          },
          select: { requesterId: true, receiverId: true },
        }),
        id === viewerId
          ? Promise.resolve(null)
          : this.prisma.friendship.findFirst({
              where: {
                OR: [
                  { requesterId: viewerId, receiverId: id },
                  { requesterId: id, receiverId: viewerId },
                ],
              },
              select: { requesterId: true, status: true },
            }),
        this.prisma.user.findUnique({
          where: { id: viewerId },
          select: {
            memberships: { select: { serverId: true } },
            ownedServers: { select: { id: true } },
          },
        }),
      ]);

    const targetFriends = targetFriendships.map((friendship) =>
      friendship.requesterId === id ? friendship.receiver : friendship.requester,
    );
    const viewerFriendIds = new Set(
      viewerFriendships.map((friendship) =>
        friendship.requesterId === viewerId ? friendship.receiverId : friendship.requesterId,
      ),
    );
    const mutualConnections = targetFriends.filter((friend) => viewerFriendIds.has(friend.id));
    const viewerServerIds = new Set([
      ...(viewerCommunities?.memberships.map((membership) => membership.serverId) || []),
      ...(viewerCommunities?.ownedServers.map((server) => server.id) || []),
    ]);
    const communityMap = new Map(
      [...user.memberships.map(({ server }) => server), ...user.ownedServers].map((server) => [
        server.id,
        server,
      ]),
    );
    const communities = Array.from(communityMap.values()).map((server) => ({
      id: server.id,
      name: server.name,
      iconUrl: server.iconUrl,
      memberCount: server._count.members,
      isMutual: viewerServerIds.has(server.id),
    }));

    return {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      bio: user.bio,
      createdAt: user.createdAt,
      selectedCategories: user.selectedCategories,
      stats: {
        postCount: user._count.posts,
        friendCount: user._count.sentRequests + user._count.receivedRequests,
        communityCount: communities.length,
      },
      topCollaborators: targetFriends.slice(0, 3),
      mutualConnections: mutualConnections.slice(0, 3),
      mutualConnectionCount: mutualConnections.length,
      communities: communities.slice(0, 3),
      relationship: relationship
        ? {
            status: relationship.status,
            requestedByViewer: relationship.requesterId === viewerId,
          }
        : null,
    };
  }

  async getUserPosts(userId: string, viewerId: string) {
    const authoredPosts = await this.prisma.post.findMany({
      where: { authorId: userId, status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, username: true, avatar: true } },
        attachments: true,
      },
    });
    const posts = await withPostEngagement(this.prisma, authoredPosts, viewerId);

    return posts.map((post) => ({
      id: post.id,
      content: post.content,
      attachments: post.attachments,
      createdAt: post.createdAt,
      author: post.author,
      isLiked: post.isLiked ?? false,
      stats: {
        likeCount: post._count.likes,
        commentCount: post._count.comments,
      },
    }));
  }
}
