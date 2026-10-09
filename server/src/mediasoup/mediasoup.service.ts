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
        {
          kind: "video",
          mimeType: "video/VP8",
          clockRate: 90000,
          parameters: {
            "x-google-start-bitrate": 1000,
          },
        },
        {
          kind: "video",
          mimeType: "video/VP9",
          clockRate: 90000,
          parameters: {
            "profile-id": 2,
            "x-google-start-bitrate": 1000,
          },
        },
        {
          kind: "video",
          mimeType: "video/h264",
          clockRate: 90000,
          parameters: {
            "packetization-mode": 1,
            "profile-level-id": "4d0032",
            "level-asymmetry-allowed": 1,
            "x-google-start-bitrate": 1000,
          },
        },
        {
          kind: "video",
          mimeType: "video/h264",
          clockRate: 90000,
          parameters: {
            "packetization-mode": 1,
            "profile-level-id": "42e01f",
            "level-asymmetry-allowed": 1,
            "x-google-start-bitrate": 1000,
          },
        },
      ],
    });

    this.logger.log("Mediasoup worker and router initialized");
  }

  async createTransport() {
    const listenIp = process.env.MEDIASOUP_LISTEN_IP || "0.0.0.0";
    const announcedAddress = process.env.MEDIASOUP_ANNOUNCED_IP || undefined;
    const minPort = Number(process.env.MEDIASOUP_MIN_PORT || 40000);
    const maxPort = Number(process.env.MEDIASOUP_MAX_PORT || 40100);

    if (
      !Number.isInteger(minPort) ||
      !Number.isInteger(maxPort) ||
      minPort < 1 ||
      maxPort > 65535 ||
      minPort > maxPort
    ) {
      throw new Error("Invalid mediasoup port range");
    }

    if (
      process.env.NODE_ENV === "production" &&
      (listenIp === "0.0.0.0" || listenIp === "::") &&
      !announcedAddress
    ) {
      throw new Error(
        "MEDIASOUP_ANNOUNCED_IP is required in production when listening on a wildcard address",
      );
    }

    const portRange = { min: minPort, max: maxPort };

    const transport = await this.router.createWebRtcTransport({
      listenInfos: [
        {
          protocol: "udp",
          ip: listenIp,
          announcedAddress,
          portRange,
        },
        {
          protocol: "tcp",
          ip: listenIp,
          announcedAddress,
          portRange,
        },
      ],
    });

    return transport;
  }
}
