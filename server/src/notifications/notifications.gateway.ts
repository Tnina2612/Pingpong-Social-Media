import { Logger, UseFilters } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from "@nestjs/websockets";
import { SentryGlobalFilter } from "@sentry/nestjs/setup";
import { Server, Socket } from "socket.io";

@UseFilters(new SentryGlobalFilter())
@WebSocketGateway({
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(NotificationsGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwt: JwtService) {}

  async handleConnection(client: Socket) {
    const token = client.handshake.auth.token;

    if (!token) {
      client.disconnect();
      return;
    }

    try {
      const payload = this.jwt.verify(token);
      client.data.userId = payload.sub;
      client.join(payload.sub); // Join room with their user ID
      this.logger.log(`Notifications: user ${payload.sub} connected (${client.id})`);
    } catch (error) {
      client.disconnect();
      const message = error instanceof Error ? error.message : String(error);
      throw new WsException(`Connection failed: ${message}`);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Notifications: client ${client.id} disconnected`);
  }

  sendNotification(userId: string, notification: any) {
    this.server.to(userId).emit("new-notification", notification);
  }
}
