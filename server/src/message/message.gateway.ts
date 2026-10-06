import { RequirePermission } from "@libs/common/decorators";
import { ServerPermission } from "@libs/common/enums";
import { UseFilters, UseGuards } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from "@nestjs/websockets";
import { SentryGlobalFilter } from "@sentry/nestjs/setup";
import { Server, Socket } from "socket.io";
import { WsServerPermissionGuard } from "src/auth/guards";
import { PrismaService } from "src/prisma/prisma.service";
import type { WsJoinChannelPayload, WsLeaveChannelPayload } from "./interfaces";

@UseFilters(new SentryGlobalFilter())
@WebSocketGateway({
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  },
})
export class MessageGateway {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    const token = client.handshake.auth.token;

    if (!token) {
      client.disconnect();
      return;
    }

    try {
      const payload = this.jwt.verify(token);
      client.data.userId = payload.sub;
      client.data.username = payload.username;
      console.log(`User connected: ${payload.username} (${client.id})`);

      // Broadcast that user came online
      this.server.emit("userStatus", { userId: payload.sub, status: "ONLINE" });
    } catch (error) {
      client.disconnect();
      const message = error instanceof Error ? error.message : String(error);
      throw new WsException(`Connection failed: ${message}`);
    }
  }

  handleDisconnect(client: Socket) {
    if (client.data.userId) {
      this.server.emit("userStatus", {
        userId: client.data.userId,
        status: "OFFLINE",
      });
    }
  }

  @UseGuards(WsServerPermissionGuard)
  @RequirePermission(ServerPermission.SEND_MESSAGES)
  @SubscribeMessage("join-channel")
  async handleJoinChannel(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: WsJoinChannelPayload,
  ) {
    const channel = await this.prisma.channel.findUnique({
      where: { id: data.channelId },
    });

    if (!channel) {
      throw new WsException("Channel not found");
    }

    client.join(data.channelId);
  }

  @UseGuards(WsServerPermissionGuard)
  @RequirePermission(ServerPermission.SEND_MESSAGES)
  @SubscribeMessage("leave-channel")
  async handleLeaveChannel(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: WsLeaveChannelPayload,
  ) {
    const channel = await this.prisma.channel.findUnique({
      where: { id: data.channelId },
    });

    if (!channel) {
      throw new WsException("Channel not found");
    }

    client.leave(data.channelId);
  }

  // ─── Typing Indicators ──────────────────────────────────────────────

  @SubscribeMessage("typing-start")
  handleTypingStart(@ConnectedSocket() client: Socket, @MessageBody() data: { channelId: string }) {
    client.to(data.channelId).emit("typing-start", {
      channelId: data.channelId,
      userId: client.data.userId,
      username: client.data.username,
    });
  }

  @SubscribeMessage("typing-stop")
  handleTypingStop(@ConnectedSocket() client: Socket, @MessageBody() data: { channelId: string }) {
    client.to(data.channelId).emit("typing-stop", {
      channelId: data.channelId,
      userId: client.data.userId,
    });
  }

  // ─── Pin / Unpin Message ────────────────────────────────────────────

  @UseGuards(WsServerPermissionGuard)
  @RequirePermission(ServerPermission.MANAGE_MESSAGES)
  @SubscribeMessage("pin-message")
  async handlePinMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { channelId: string; messageId: string; serverId: string },
  ) {
    const message = await this.prisma.message.findUnique({
      where: { id: data.messageId },
    });

    if (!message || message.channelId !== data.channelId) {
      throw new WsException("Message not found in this channel");
    }

    this.server.to(data.channelId).emit("message-pinned", {
      channelId: data.channelId,
      messageId: data.messageId,
      pinnedBy: client.data.userId,
    });
  }

  // ─── Direct Message Conversations ──────────────────────────────────

  @SubscribeMessage("join-conversation")
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: data.conversationId },
    });

    if (!conversation) {
      throw new WsException("Conversation not found");
    }

    if (
      conversation.userOneId !== client.data.userId &&
      conversation.userTwoId !== client.data.userId
    ) {
      throw new WsException("Not a member of this conversation");
    }

    client.join(data.conversationId);
  }

  @SubscribeMessage("leave-conversation")
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.leave(data.conversationId);
  }
}
