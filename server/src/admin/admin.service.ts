import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getAllPlatformUsers() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        role: true,
        isActivated: true,
        createdAt: true,
        lastSeen: true,
        _count: {
          select: {
            posts: true,
            comments: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return users;
  }

  async banUserGlobally(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, role: true },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.role === "SUPER_ADMIN") {
      throw new NotFoundException("Cannot ban a Super Admin");
    }

    // Soft-ban: deactivate account and revoke refresh token
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        isActivated: false,
        refreshToken: null,
      },
    });

    this.logger.warn(`User ${user.username} (${userId}) has been globally banned`);

    return { success: true, message: `User ${user.username} has been banned` };
  }

  async deleteAnyPost(postId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true, status: true },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    await this.prisma.post.delete({
      where: { id: postId },
    });

    this.logger.warn(`Post ${postId} by user ${post.authorId} deleted by admin`);

    return { success: true, message: "Post deleted" };
  }

  async getStats() {
    const [userCount, postCount, serverCount] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.post.count(),
      this.prisma.server.count(),
    ]);

    return {
      users: userCount,
      posts: postCount,
      servers: serverCount,
    };
  }

  async promoteUser(userId: string, role: "MODERATOR" | "SUPER_ADMIN") {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, username: true, role: true },
    });

    this.logger.log(`User ${user.username} promoted to ${role}`);
    return updated;
  }

  async demoteUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, role: true },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { role: "USER" },
      select: { id: true, username: true, role: true },
    });

    this.logger.log(`User ${user.username} demoted to USER`);
    return updated;
  }
}
