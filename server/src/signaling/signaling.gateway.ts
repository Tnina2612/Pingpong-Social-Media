import { Logger, UseFilters } from "@nestjs/common";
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
import { MediasoupService } from "src/mediasoup/mediasoup.service";
import { PrismaService } from "src/prisma/prisma.service";

@UseFilters(new SentryGlobalFilter())
@WebSocketGateway({
  namespace: "/signaling",
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  },
})
export class SignalingGateway {
  private readonly logger = new Logger(SignalingGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly media: MediasoupService,
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  // ─── Auth on connection ───────────────────────────────────────────

  async handleConnection(client: Socket) {
    const token = client.handshake.auth.token;

    if (!token) {
      this.logger.warn(`Signaling: client ${client.id} connected without token`);
      client.disconnect();
      return;
    }

    try {
      const payload = this.jwt.verify(token);
      client.data.userId = payload.sub;
      client.data.username = payload.username;
      this.logger.log(`Signaling: user ${payload.username} connected (${client.id})`);
    } catch (error) {
      this.logger.warn(`Signaling: invalid token from ${client.id}`);
      client.disconnect();
      const message = error instanceof Error ? error.message : String(error);
      throw new WsException(`Connection failed: ${message}`);
    }
  }

  // ─── Join a voice channel (SFU room) ──────────────────────────────

  @SubscribeMessage("join-sfu")
  async joinSfu(@ConnectedSocket() client: Socket, @MessageBody() { channelId, serverId }) {
    const userId = client.data.userId;

    if (!userId) {
      throw new WsException("Not authenticated");
    }

    // Verify membership in the server
    const member = await this.prisma.member.findUnique({
      where: { userId_serverId: { userId, serverId } },
    });
    if (!member) {
      throw new WsException("You are not a member of this server");
    }

    // Verify the channel exists and is a VOICE channel
    const channel = await this.prisma.channel.findUnique({
      where: { id: channelId },
    });
    if (!channel || channel.serverId !== serverId) {
      throw new WsException("Voice channel not found");
    }
    if (channel.type !== "VOICE") {
      throw new WsException("Channel is not a voice channel");
    }

    // Leave any previous SFU room first
    await this.leaveSfu(client);

    if (!this.media.rooms.has(channelId)) {
      const audioObserver = await this.media.router.createAudioLevelObserver({
        maxEntries: 5,
        threshold: -65,
        interval: 800,
      });
      const room = {
        serverId,
        users: new Map(),
        producers: new Map(),
        audioObserver,
      };

      audioObserver.on("volumes", (volumes) => {
        const speakers = volumes
          .map(({ producer }) => {
            const data = room.producers.get(producer.id);
            return data?.user.id;
          })
          .filter(Boolean);

        this.server.to(channelId).emit("active-speaker", {
          channelId,
          speakers,
        });
      });

      this.media.rooms.set(channelId, room);
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        avatar: true,
      },
    });

    client.data.user = user;
    const room = this.media.rooms.get(channelId);
    room?.users.set(client.id, user);

    client.join(channelId);
    const producers = Array.from(room?.producers.keys() || []);

    this.server.to(channelId).emit("user-joined", {
      channelId,
      user,
    });
    return {
      joined: true,
      rtpCapabilities: this.media.router.rtpCapabilities,
      producers,
    };
  }

  // ─── WebRTC Transport ─────────────────────────────────────────────

  @SubscribeMessage("create-transport")
  async createTransport(@ConnectedSocket() client: Socket) {
    if (!client.data.userId) {
      throw new WsException("Not authenticated");
    }

    const transport = await this.media.createTransport();

    if (!this.media.transports.has(client.id)) {
      this.media.transports.set(client.id, []);
    }
    this.media.transports.get(client.id)?.push(transport);

    return {
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters,
    };
  }

  @SubscribeMessage("connect-transport")
  async connectTransport(
    @ConnectedSocket() client: Socket,
    @MessageBody() { transportId, dtlsParameters },
  ) {
    const transports = this.media.transports.get(client.id);

    const transport = transports?.find((t) => t.id === transportId);
    if (!transport) throw new WsException("Transport not found");
    await transport.connect({ dtlsParameters });

    return { connected: true };
  }

  // ─── Produce / Consume ────────────────────────────────────────────

  @SubscribeMessage("produce")
  async produce(
    @ConnectedSocket() client: Socket,
    @MessageBody() { transportId, kind, rtpParameters, channelId },
  ) {
    const transports = this.media.transports.get(client.id);
    const transport = transports?.find((t) => t.id === transportId);

    if (!transport) throw new WsException("Transport not found");

    const producer = await transport.produce({
      kind,
      rtpParameters,
    });

    const room = this.media.rooms.get(channelId);

    if (kind === "audio") {
      room?.audioObserver?.addProducer({
        producerId: producer.id,
      });
    }

    const user = client.data.user;
    room?.producers.set(producer.id, {
      socketId: client.id,
      producer,
      user,
    });

    client.to(channelId).emit("new-producer", {
      channelId,
      producerId: producer.id,
      kind,
    });

    return { id: producer.id };
  }

  @SubscribeMessage("get-producers")
  getProducers(@MessageBody() { channelId }) {
    const room = this.media.rooms.get(channelId);
    if (!room) return [];
    return Array.from(room.producers.keys());
  }

  @SubscribeMessage("consume")
  async consume(
    @ConnectedSocket() client: Socket,
    @MessageBody() { transportId, producerId, rtpCapabilities },
  ) {
    const transports = this.media.transports.get(client.id);
    const transport = transports?.find((t) => t.id === transportId);

    if (!transport) throw new WsException("Transport not found");

    if (
      !this.media.router.canConsume({
        producerId,
        rtpCapabilities,
      })
    ) {
      throw new WsException("Cannot consume");
    }

    const consumer = await transport.consume({
      producerId,
      rtpCapabilities,
      paused: false,
    });
    if (!this.media.consumers.has(client.id)) {
      this.media.consumers.set(client.id, []);
    }

    this.media.consumers.get(client.id)?.push(consumer);
    const room = Array.from(this.media.rooms.values()).find((r) => r.producers.has(producerId));
    const producerData = room?.producers.get(producerId);
    return {
      id: consumer.id,
      producerId,
      kind: consumer.kind,
      rtpParameters: consumer.rtpParameters,
      type: consumer.type,
      user: producerData?.user,
    };
  }

  // ─── Toggle mute (server-side mute/unmute of own producer) ────────

  @SubscribeMessage("toggle-mute")
  async toggleMute(
    @ConnectedSocket() client: Socket,
    @MessageBody() { producerId, paused }: { producerId: string; paused: boolean },
  ) {
    let targetProducer: any = null;

    this.media.rooms.forEach((room) => {
      const data = room.producers.get(producerId);
      if (data && data.socketId === client.id) {
        targetProducer = data.producer;
      }
    });

    if (!targetProducer) {
      throw new WsException("Producer not found");
    }

    if (paused) {
      await targetProducer.pause();
    } else {
      await targetProducer.resume();
    }

    return { producerId, paused };
  }

  // ─── Disconnect / Leave ───────────────────────────────────────────

  handleDisconnect(client: Socket) {
    const transports = this.media.transports.get(client.id) || [];
    transports.forEach((t) => {
      t.close();
    });

    const consumers = this.media.consumers.get(client.id) || [];
    consumers.forEach((c) => {
      c.close();
    });
    this.media.rooms.forEach((room, roomId) => {
      room.producers.forEach((value, producerId) => {
        if (value.socketId === client.id) {
          value.producer.close();
          room.producers.delete(producerId);

          // notify others
          this.server.to(roomId).emit("producer-closed", {
            producerId,
          });
        }
      });
      const user = room.users.get(client.id);

      room.users.delete(client.id);
      if (user) {
        this.server.to(roomId).emit("user-left", {
          channelId: roomId,
          user,
        });
      }
    });

    this.media.transports.delete(client.id);
    this.media.consumers.delete(client.id);
  }

  @SubscribeMessage("leave-sfu")
  async leaveSfu(@ConnectedSocket() client: Socket) {
    this.media.rooms.forEach((room, roomId) => {
      if (!room.users.has(client.id)) return;

      const user = room.users.get(client.id);

      room.users.delete(client.id);
      room.producers.forEach((value, producerId) => {
        if (value.socketId === client.id) {
          value.producer.close();
          room.producers.delete(producerId);

          this.server.to(roomId).emit("producer-closed", {
            producerId,
          });
        }
      });

      //notify user
      this.server.to(roomId).emit("user-left", {
        channelId: roomId,
        user,
      });
      client.leave(roomId);
      if (room.users.size === 0) {
        room.audioObserver?.close();
        this.media.rooms.delete(roomId);
      }
    });
  }

  @SubscribeMessage("get-voice-participants")
  async getVoiceParticipants(@MessageBody() { serverId }) {
    const result: Record<string, any[]> = {};

    const channels = await this.prisma.channel.findMany({
      where: {
        serverId,
        type: "VOICE",
      },
      select: { id: true },
    });

    channels.forEach((ch) => {
      result[ch.id] = [];
    });
    this.media.rooms.forEach((room, channelId) => {
      if (room.serverId !== serverId) return;
      const users = Array.from(room.users.values());
      result[channelId] = users;
    });

    return result;
  }
}
