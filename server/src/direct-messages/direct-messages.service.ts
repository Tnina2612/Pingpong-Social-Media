import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { MessageGateway } from "src/message/message.gateway";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateDmDto, UpdateDmDto } from "./dto";

const MAX_MESSAGE_PAGE_SIZE = 100;

@Injectable()
export class DirectMessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly messageGateway: MessageGateway,
  ) {}

  async searchRecipients(userId: string, query: string) {
    const normalizedQuery = query.trim();

    return this.prisma.user.findMany({
      where: {
        id: { not: userId },
        ...(normalizedQuery
          ? { username: { contains: normalizedQuery, mode: "insensitive" as const } }
          : {}),
      },
      select: {
        id: true,
        username: true,
        avatar: true,
        bio: true,
        lastSeen: true,
      },
      orderBy: { username: "asc" },
      take: 20,
    });
  }

  async getConversations(userId: string) {
    return this.prisma.conversation.findMany({
      where: {
        OR: [{ userOneId: userId }, { userTwoId: userId }],
      },
      include: {
        userOne: {
          select: { id: true, username: true, avatar: true, bio: true, lastSeen: true },
        },
        userTwo: {
          select: { id: true, username: true, avatar: true, bio: true, lastSeen: true },
        },
        directMessages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
  }

  /**
   * One page of a conversation, oldest message first. Without a cursor this is the newest page;
   * pass the oldest loaded message ID as `cursor` to load the page before it.
   */
  async getMessages(userId: string, conversationId: string, cursor?: string, limit = 50) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation || (conversation.userOneId !== userId && conversation.userTwoId !== userId)) {
      throw new ForbiddenException("Cannot access this conversation");
    }

    const take = Math.min(Math.max(limit, 1), MAX_MESSAGE_PAGE_SIZE);
    const newestFirst = await this.prisma.directMessage.findMany({
      where: { conversationId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take,
      ...(cursor && { skip: 1, cursor: { id: cursor } }),
      include: {
        sender: { select: { id: true, username: true, avatar: true } },
      },
    });

    return newestFirst.reverse();
  }

  async create(userId: string, dto: CreateDmDto) {
    let conversation = await this.prisma.conversation.findFirst({
      where: {
        OR: [
          { userOneId: userId, userTwoId: dto.receiverId },
          { userOneId: dto.receiverId, userTwoId: userId },
        ],
      },
    });

    if (!conversation) {
      conversation = await this.prisma.conversation.create({
        data: {
          userOneId: userId,
          userTwoId: dto.receiverId,
        },
      });
    }

    const dm = await this.prisma.directMessage.create({
      data: {
        content: dto.content,
        conversationId: conversation.id,
        senderId: userId,
      },
      include: {
        sender: { select: { id: true, username: true, avatar: true } },
      },
    });

    this.messageGateway.server.to(conversation.id).emit("new-direct-message", dm);

    return dm;
  }

  async update(userId: string, messageId: string, dto: UpdateDmDto) {
    const dm = await this.prisma.directMessage.findUnique({
      where: { id: messageId },
    });

    if (!dm) throw new NotFoundException("Message not found");
    if (dm.senderId !== userId) throw new ForbiddenException("Not your message");

    const updated = await this.prisma.directMessage.update({
      where: { id: messageId },
      data: { content: dto.content },
      include: {
        sender: { select: { id: true, username: true, avatar: true } },
      },
    });

    this.messageGateway.server.to(dm.conversationId).emit("update-direct-message", updated);

    return updated;
  }

  async delete(userId: string, messageId: string) {
    const dm = await this.prisma.directMessage.findUnique({
      where: { id: messageId },
    });

    if (!dm) throw new NotFoundException("Message not found");
    if (dm.senderId !== userId) throw new ForbiddenException("Not your message");

    await this.prisma.directMessage.update({
      where: { id: messageId },
      data: { deleted: true, content: null },
    });

    this.messageGateway.server
      .to(dm.conversationId)
      .emit("delete-direct-message", { id: messageId });
  }
}
