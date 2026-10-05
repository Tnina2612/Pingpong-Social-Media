import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import Redis from "ioredis";
import { PrismaService } from "src/prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(
    @Inject("REDIS") private redis: Redis,
    private readonly prisma: PrismaService,
  ) {}

  async triggerVectorInitialization(userId: string, topics: string[]) {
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
            ownedServers: true,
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
        communityCount: user._count.memberships + user._count.ownedServers,
      },
      topCollaborators,
    };
  }

  async getMyPosts(userId: string) {
    const posts = await this.prisma.post.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, username: true, avatar: true } },
        attachments: true,
        likes: {
          where: { userId },
          select: { userId: true },
        },
        _count: { select: { likes: true, comments: true } },
      },
    });

    return posts.map((post) => ({
      id: post.id,
      content: post.content,
      attachments: post.attachments,
      createdAt: post.createdAt,
      author: post.author,
      isLiked: post.likes.length > 0,
      stats: {
        likeCount: post._count.likes,
        commentCount: post._count.comments,
      },
    }));
  }

  async updateMe(userId: string, data: any) {
    if (data.username) {
      const existing = await this.prisma.user.findUnique({
        where: { username: data.username },
      });
      if (existing && existing.id !== userId) {
        throw new BadRequestException("Username is already taken");
      }
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        bio: true,
      },
    });

    return updatedUser;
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
    const posts = await this.prisma.post.findMany({
      where: { authorId: userId, status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, username: true, avatar: true } },
        attachments: true,
        likes: {
          where: { userId: viewerId },
          select: { userId: true },
        },
        _count: { select: { likes: true, comments: true } },
      },
    });

    return posts.map((post) => ({
      id: post.id,
      content: post.content,
      attachments: post.attachments,
      createdAt: post.createdAt,
      author: post.author,
      isLiked: post.likes.length > 0,
      stats: {
        likeCount: post._count.likes,
        commentCount: post._count.comments,
      },
    }));
  }
}
