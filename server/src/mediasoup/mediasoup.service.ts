import { Injectable, Logger } from "@nestjs/common";
import * as mediasoup from "mediasoup";

@Injectable()
export class MediasoupService {
  private readonly logger = new Logger(MediasoupService.name);

  worker!: mediasoup.types.Worker;
  router!: mediasoup.types.Router;

  rooms = new Map<
    string,
    {
      serverId: string;
      users: Map<string, any>;
      producers: Map<string, any>;
      audioObserver?: mediasoup.types.AudioLevelObserver;
    }
  >();
  transports = new Map<string, any[]>(); // socketId -> transports[]
  consumers = new Map<string, any[]>(); // socketId -> consumers[]
  async init() {
    this.worker = await mediasoup.createWorker();

    this.router = await this.worker.createRouter({
      mediaCodecs: [
        {
          kind: "audio",
          mimeType: "audio/opus",
          clockRate: 48000,
          channels: 2,
        },
      ],
    });

    this.logger.log("Mediasoup worker and router initialized");
  }

  async createTransport() {
    const listenIp = process.env.MEDIASOUP_LISTEN_IP || "0.0.0.0";
    const announcedIp = process.env.MEDIASOUP_ANNOUNCED_IP || undefined;

    const transport = await this.router.createWebRtcTransport({
      listenIps: [{ ip: listenIp, announcedIp }],
      enableUdp: true,
      enableTcp: true,
      preferUdp: true,
    });

    return transport;
  }
}
