import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, TargetLikeType } from "@prisma/client";
import { InteractionType } from "src/feed/dto/track-interaction.dto";
import { FeedService } from "src/feed/feed.service";
import { NotificationsService } from "src/notifications/notifications.service";
import { PrismaService } from "src/prisma/prisma.service";
import { ToggleLikeDto } from "./dto";

@Injectable()
export class LikesService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
    private feed: FeedService,
  ) {}

  async toggleLike(userId: string, dto: ToggleLikeDto) {
    const { targetId, type } = dto;
    const isPost = type === TargetLikeType.POST;

    // Ensure post or comment exists
    if (isPost) {
      const post = await this.prisma.post.findUnique({
        where: { id: targetId },
      });
      if (!post) throw new NotFoundException("Post not found");
    } else {
      const comment = await this.prisma.comment.findUnique({
        where: { id: targetId },
      });
      if (!comment) throw new NotFoundException("Comment not found");
    }

    try {
      // Try to create the "Like" first (Optimistic assumption: User wants to Like)
      await this.prisma.like.create({
        data: {
          userId,
          targetType: type,
          postId: isPost ? targetId : null,
          commentId: !isPost ? targetId : null,
        },
      });

      if (isPost) {
        const post = await this.prisma.post.findUnique({ where: { id: targetId } });
        if (post && post.authorId !== userId) {
          await this.notifications.createNotification({
            recipientId: post.authorId,
            issuerId: userId,
            type: "POST_LIKE",
            postId: targetId,
          });
          // Liking someone else's post teaches the feed about the user's interests.
          await this.feed.recordInteraction(userId, targetId, InteractionType.LIKE);
        }
      }

      return { isLiked: true };
    } catch (error) {
      // Unique Constraint Violation
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        try {
          await this.prisma.like.delete({
            // Prisma's compound unique key naming
            where: isPost
              ? { postId_userId: { postId: targetId, userId } }
              : { commentId_userId: { commentId: targetId, userId } },
          });
          return { isLiked: false };
        } catch (deleteError) {
          // Edge case: If a concurrent request deleted it between our create-fail
          // and this delete, it is effectively "unliked" already
          if (
            deleteError instanceof Prisma.PrismaClientKnownRequestError &&
            deleteError.code === "P2025"
          ) {
            return { isLiked: false };
          }
          throw deleteError;
        }
      }

      throw error;
    }
  }
}
