import { AttachmentStatus, AttachmentType } from "@prisma/client";
import { AttachmentCleanupService } from "./cleanup.service";

describe("AttachmentCleanupService", () => {
  const prisma = {
    attachment: { findMany: jest.fn(), deleteMany: jest.fn() },
  };
  const cloudinary = { deleteFile: jest.fn() };
  let service: AttachmentCleanupService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AttachmentCleanupService(prisma as never, cloudinary as never);
  });

  it("finds temporary attachments older than five minutes", async () => {
    const now = new Date("2026-10-09T12:00:00.000Z").getTime();
    jest.spyOn(Date, "now").mockReturnValue(now);
    prisma.attachment.findMany.mockResolvedValue([]);

    await service.cleanTempAttachments();

    expect(prisma.attachment.findMany).toHaveBeenCalledWith({
      where: {
        status: AttachmentStatus.TEMP,
        createdAt: { lt: new Date("2026-10-09T11:55:00.000Z") },
      },
    });
    jest.restoreAllMocks();
  });

  it("does nothing when no expired attachments exist", async () => {
    prisma.attachment.findMany.mockResolvedValue([]);

    await service.cleanTempAttachments();

    expect(cloudinary.deleteFile).not.toHaveBeenCalled();
    expect(prisma.attachment.deleteMany).not.toHaveBeenCalled();
  });

  it("deletes each Cloudinary resource using the correct resource type", async () => {
    prisma.attachment.findMany.mockResolvedValue([
      { id: "image", publicId: "image-id", type: AttachmentType.IMAGE },
      { id: "file", publicId: "file-id", type: AttachmentType.FILE },
      { id: "video", publicId: "video-id", type: AttachmentType.VIDEO },
      { id: "audio", publicId: "audio-id", type: AttachmentType.AUDIO },
    ]);
    cloudinary.deleteFile.mockResolvedValue({ result: "ok" });
    prisma.attachment.deleteMany.mockResolvedValue({ count: 4 });

    await service.cleanTempAttachments();

    expect(cloudinary.deleteFile).toHaveBeenCalledWith("image-id", "image");
    expect(cloudinary.deleteFile).toHaveBeenCalledWith("file-id", "raw");
    expect(cloudinary.deleteFile).toHaveBeenCalledWith("video-id", "video");
    expect(cloudinary.deleteFile).toHaveBeenCalledWith("audio-id", "video");
    expect(prisma.attachment.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["image", "file", "video", "audio"] } },
    });
  });

  it("does not delete database records if Cloudinary cleanup fails", async () => {
    prisma.attachment.findMany.mockResolvedValue([
      { id: "image", publicId: "image-id", type: AttachmentType.IMAGE },
    ]);
    cloudinary.deleteFile.mockRejectedValue(new Error("Cloudinary unavailable"));

    await expect(service.cleanTempAttachments()).rejects.toThrow("Cloudinary unavailable");
    expect(prisma.attachment.deleteMany).not.toHaveBeenCalled();
  });
});
