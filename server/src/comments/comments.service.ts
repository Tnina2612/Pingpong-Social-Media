import { Injectable, NotFoundException } from "@nestjs/common";
import { InteractionType } from "src/feed/dto/track-interaction.dto";
import { FeedService } from "src/feed/feed.service";
import { NotificationsService } from "src/notifications/notifications.service";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateCommentDto } from "./dto";
import { CommentResponseDto } from "./response";

@Injectable()
export class CommentsService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
    private feed: FeedService,
  ) {}

  private mapToDto(comments: any[]): CommentResponseDto[] {
    return comments.map((c) => ({
      id: c.id,
      content: c.content,
      mediaUrls: c.mediaUrls,
      createdAt: c.createdAt,
      parentId: c.parentId,
      author: {
        id: c.author.id,
        username: c.author.username,
        avatar: c.author.avatar,
      },
      isLiked: c.likes.length > 0,
      stats: {
        likeCount: c._count.likes,
        replyCount: c._count.replies,
      },
    }));
  }

  /**
   * Like and reply counts for these comments only. A relation `_count` on a multi-row query
   * groups the entire Like and Comment tables (see posts/post-engagement.ts).
   */
  private async withCounts<T extends { id: string }>(comments: T[]) {
    if (comments.length === 0) return [];

    const commentIds = comments.map((comment) => comment.id);
    const [likeGroups, replyGroups] = await Promise.all([
      this.prisma.like.groupBy({
        by: ["commentId"],
        where: { commentId: { in: commentIds } },
        _count: { _all: true },
      }),
      this.prisma.comment.groupBy({
        by: ["parentId"],
        where: { parentId: { in: commentIds } },
        _count: { _all: true },
      }),
    ]);
    const likeCounts = new Map(likeGroups.map((group) => [group.commentId, group._count._all]));
    const replyCounts = new Map(replyGroups.map((group) => [group.parentId, group._count._all]));

    return comments.map((comment) => ({
      ...comment,
      _count: {
        likes: likeCounts.get(comment.id) ?? 0,
        replies: replyCounts.get(comment.id) ?? 0,
      },
    }));
  }

  async findByPost(postId: string, userId: string, page = 1): Promise<CommentResponseDto[]> {
    const take = 10;
    const skip = (page - 1) * take;

    const comments = await this.prisma.comment.findMany({
      where: { postId, parentId: null }, // Only root comments
      take,
      skip,
      orderBy: { createdAt: "desc" }, // Newest first
      include: {
        author: { select: { id: true, username: true, avatar: true } },
        likes: {
          where: { userId }, // Check if CURRENT user liked it
          select: { userId: true },
        },
      },
    });

    return this.mapToDto(await this.withCounts(comments));
  }

  async findReplies(commentId: string, userId: string): Promise<CommentResponseDto[]> {
    const replies = await this.prisma.comment.findMany({
      where: { parentId: commentId },
      orderBy: { createdAt: "asc" }, // Oldest first (chronological conversation)
      include: {
        author: { select: { id: true, username: true, avatar: true } },
        likes: {
          where: { userId },
          select: { userId: true },
        },
      },
    });

    return this.mapToDto(await this.withCounts(replies));
  }

  async create(userId: string, dto: CreateCommentDto) {
    let targetUserId: string | null = null;
    let targetPostId: string | null = null;
    let postAuthorId: string | null = null;

    // Ensure original post exists
    if (dto.postId) {
      const post = await this.prisma.post.findUnique({
        where: { id: dto.postId },
      });
      if (!post) throw new NotFoundException("Original post not found");
      targetUserId = post.authorId;
      targetPostId = post.id;
      postAuthorId = post.authorId;
    }

    // If it's a reply, ensure parent exists
    if (dto.parentId) {
      const parent = await this.prisma.comment.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) throw new NotFoundException("Parent comment not found");
      targetUserId = parent.authorId; // Notify parent comment author
    }

    const comment = await this.prisma.comment.create({
      data: {
        ...dto,
        authorId: userId,
      },
    });

    if (targetUserId && targetUserId !== userId) {
      await this.notifications.createNotification({
        recipientId: targetUserId,
        issuerId: userId,
        type: "POST_COMMENT",
        postId: targetPostId || undefined,
        content: dto.content?.substring(0, 100), // snippet of comment
      });
    }

    // Commenting on someone else's post teaches the feed about the user's interests.
    if (targetPostId && postAuthorId !== userId) {
      await this.feed.recordInteraction(userId, targetPostId, InteractionType.COMMENT);
    }

    return comment;
  }
}
