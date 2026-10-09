import * as mediasoup from "mediasoup";
import { MediasoupService } from "./mediasoup.service";

jest.mock("mediasoup", () => ({ createWorker: jest.fn() }));

describe("MediasoupService", () => {
  const originalEnv = process.env;
  const createWorker = mediasoup.createWorker as jest.Mock;
  let service: MediasoupService;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv, NODE_ENV: "test" };
    delete process.env.MEDIASOUP_LISTEN_IP;
    delete process.env.MEDIASOUP_ANNOUNCED_IP;
    delete process.env.MEDIASOUP_MIN_PORT;
    delete process.env.MEDIASOUP_MAX_PORT;
    service = new MediasoupService();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("creates a worker and router with the supported codecs", async () => {
    const router = { createWebRtcTransport: jest.fn() };
    const worker = { createRouter: jest.fn().mockResolvedValue(router) };
    createWorker.mockResolvedValue(worker);

    await service.init();

    expect(createWorker).toHaveBeenCalledWith();
    expect(worker.createRouter).toHaveBeenCalledWith({
      mediaCodecs: expect.arrayContaining([
        expect.objectContaining({ kind: "audio", mimeType: "audio/opus" }),
        expect.objectContaining({ kind: "video", mimeType: "video/VP8" }),
        expect.objectContaining({ kind: "video", mimeType: "video/VP9" }),
        expect.objectContaining({ kind: "video", mimeType: "video/h264" }),
      ]),
    });
    expect(service.worker).toBe(worker);
    expect(service.router).toBe(router);
  });

  it("creates UDP and TCP listeners in the configured port range", async () => {
    const transport = { id: "transport-1" };
    const createWebRtcTransport = jest.fn().mockResolvedValue(transport);
    service.router = { createWebRtcTransport } as never;
    process.env.MEDIASOUP_LISTEN_IP = "0.0.0.0";
    process.env.MEDIASOUP_ANNOUNCED_IP = "voice.example.com";
    process.env.MEDIASOUP_MIN_PORT = "41000";
    process.env.MEDIASOUP_MAX_PORT = "41100";

    await expect(service.createTransport()).resolves.toBe(transport);
    expect(createWebRtcTransport).toHaveBeenCalledWith({
      listenInfos: [
        {
          protocol: "udp",
          ip: "0.0.0.0",
          announcedAddress: "voice.example.com",
          portRange: { min: 41000, max: 41100 },
        },
        {
          protocol: "tcp",
          ip: "0.0.0.0",
          announcedAddress: "voice.example.com",
          portRange: { min: 41000, max: 41100 },
        },
      ],
    });
  });

  it("uses the documented default media port range", async () => {
    const createWebRtcTransport = jest.fn().mockResolvedValue({ id: "transport-1" });
    service.router = { createWebRtcTransport } as never;

    await service.createTransport();

    expect(createWebRtcTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        listenInfos: expect.arrayContaining([
          expect.objectContaining({ portRange: { min: 40000, max: 40100 } }),
        ]),
      }),
    );
  });

  it.each([
    ["not-a-number", "40100"],
    ["0", "40100"],
    ["41000", "40000"],
    ["40000", "70000"],
  ])("rejects an invalid media port range (%s-%s)", async (min, max) => {
    service.router = { createWebRtcTransport: jest.fn() } as never;
    process.env.MEDIASOUP_MIN_PORT = min;
    process.env.MEDIASOUP_MAX_PORT = max;

    await expect(service.createTransport()).rejects.toThrow("Invalid mediasoup port range");
  });

  it("requires an announced address for a wildcard production listener", async () => {
    service.router = { createWebRtcTransport: jest.fn() } as never;
    process.env.NODE_ENV = "production";
    process.env.MEDIASOUP_LISTEN_IP = "0.0.0.0";

    await expect(service.createTransport()).rejects.toThrow("MEDIASOUP_ANNOUNCED_IP is required");
  });

  it("allows a directly bindable production address without an announced address", async () => {
    const transport = { id: "transport-1" };
    const createWebRtcTransport = jest.fn().mockResolvedValue(transport);
    service.router = { createWebRtcTransport } as never;
    process.env.NODE_ENV = "production";
    process.env.MEDIASOUP_LISTEN_IP = "10.0.0.5";

    await expect(service.createTransport()).resolves.toBe(transport);
  });
});
