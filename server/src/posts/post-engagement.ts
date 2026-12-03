import type { PrismaService } from "../prisma/prisma.service";

export type PostEngagementCounts = { likes: number; comments: number };

export type WithPostEngagement<T> = T & { _count: PostEngagementCounts; isLiked?: boolean };

/**
 * Attaches like and comment counts (and, given a viewer, whether they liked each post) to a list
 * of posts, in the same `_count` shape Prisma's relation counts use.
 *
 * Prefer this to `include: { _count: { select: { likes: true, comments: true } } }` whenever
 * more than one post is loaded. For a multi-row query, Prisma compiles relation counts to a LEFT
 * JOIN against `SELECT "postId", COUNT(*) FROM "Like" GROUP BY "postId"` over the whole table,
 * so the cost grows with every like and comment on the platform rather than with the page
 * size. These grouped queries read only the rows for the requested posts, using the Like
 * (postId, userId) unique index and the Comment (postId, createdAt) index.
 */
export async function withPostEngagement<T extends { id: string }>(
  prisma: PrismaService,
  posts: T[],
  viewerId?: string,
): Promise<WithPostEngagement<T>[]> {
  if (posts.length === 0) return [];

  const postIds = posts.map((post) => post.id);
  const [likeGroups, commentGroups, viewerLikes] = await Promise.all([
    prisma.like.groupBy({
      by: ["postId"],
      where: { postId: { in: postIds } },
      _count: { _all: true },
    }),
    prisma.comment.groupBy({
      by: ["postId"],
      where: { postId: { in: postIds } },
      _count: { _all: true },
    }),
    viewerId
      ? prisma.like.findMany({
          where: { userId: viewerId, postId: { in: postIds } },
          select: { postId: true },
        })
      : Promise.resolve([]),
  ]);

  const likeCounts = new Map(likeGroups.map((group) => [group.postId, group._count._all]));
  const commentCounts = new Map(commentGroups.map((group) => [group.postId, group._count._all]));
  const likedPostIds = new Set(viewerLikes.map((like) => like.postId));

  return posts.map((post) => ({
    ...post,
    _count: {
      likes: likeCounts.get(post.id) ?? 0,
      comments: commentCounts.get(post.id) ?? 0,
    },
    ...(viewerId ? { isLiked: likedPostIds.has(post.id) } : {}),
  }));
}
