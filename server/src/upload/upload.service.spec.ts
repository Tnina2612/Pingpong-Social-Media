import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { AttachmentStatus, AttachmentType } from "@prisma/client";
import { UploadService } from "./upload.service";

describe("UploadService", () => {
  const cloudinary = { uploadFile: jest.fn(), deleteFile: jest.fn() };
  const prisma = {
    attachment: { create: jest.fn(), findFirst: jest.fn(), delete: jest.fn() },
  };
  let service: UploadService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UploadService(cloudinary as never, prisma as never);
  });

  it("rejects a missing upload", async () => {
    await expect(service.uploadAttachment(undefined as never)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
    expect(cloudinary.uploadFile).not.toHaveBeenCalled();
  });

  it.each([
    ["image/png", AttachmentType.IMAGE],
    ["video/mp4", AttachmentType.VIDEO],
    ["audio/ogg", AttachmentType.AUDIO],
    ["application/pdf", AttachmentType.FILE],
  ])("stores %s uploads as %s attachments", async (mimetype, type) => {
    const file = {
      mimetype,
      originalname: "asset.bin",
      size: 42,
      buffer: Buffer.from("file"),
    } as Express.Multer.File;
    cloudinary.uploadFile.mockResolvedValue({
      secure_url: "https://cdn.example/asset",
      public_id: "asset-id",
    });
    prisma.attachment.create.mockResolvedValue({
      id: "attachment-1",
      url: "https://cdn.example/asset",
      publicId: "asset-id",
      type,
      filename: "asset.bin",
      mimeType: mimetype,
      size: 42,
      status: AttachmentStatus.TEMP,
    });

    await expect(service.uploadAttachment(file)).resolves.toEqual({
      id: "attachment-1",
      url: "https://cdn.example/asset",
      publicId: "asset-id",
      type,
      filename: "asset.bin",
      mimeType: mimetype,
      size: 42,
      status: AttachmentStatus.TEMP,
    });
    expect(prisma.attachment.create).toHaveBeenCalledWith({
      data: {
        url: "https://cdn.example/asset",
        publicId: "asset-id",
        type,
        filename: "asset.bin",
        mimeType: mimetype,
        size: 42,
        status: AttachmentStatus.TEMP,
      },
    });
  });

  it("hides provider details when an upload fails", async () => {
    cloudinary.uploadFile.mockRejectedValue(new Error("provider credentials leaked"));

    await expect(
      service.uploadAttachment({ mimetype: "image/png" } as Express.Multer.File),
    ).rejects.toThrow("Failed to upload media");
  });

  it.each([
    [AttachmentType.IMAGE, "image"],
    [AttachmentType.FILE, "raw"],
    [AttachmentType.VIDEO, "video"],
    [AttachmentType.AUDIO, "video"],
  ] as const)("deletes %s attachments as Cloudinary %s resources", async (attachmentType, resourceType) => {
    cloudinary.deleteFile.mockResolvedValue({ result: "ok" });

    await expect(
      service.deleteAttachment({ publicId: "asset-id", attachmentType }),
    ).resolves.toEqual({ message: "Media deleted successfully", result: { result: "ok" } });
    expect(cloudinary.deleteFile).toHaveBeenCalledWith("asset-id", resourceType);
  });

  it("deletes a temporary upload by public ID and removes its record", async () => {
    prisma.attachment.findFirst.mockResolvedValue({
      id: "attachment-1",
      publicId: "asset-id",
      type: AttachmentType.VIDEO,
      status: AttachmentStatus.TEMP,
    });
    cloudinary.deleteFile.mockResolvedValue({ result: "ok" });

    await expect(
      service.deleteTemporaryAttachment({
        publicId: "asset-id",
        attachmentType: AttachmentType.IMAGE,
      }),
    ).resolves.toEqual({ message: "Media deleted successfully", result: { result: "ok" } });
    expect(prisma.attachment.findFirst).toHaveBeenCalledWith({
      where: { publicId: "asset-id", status: AttachmentStatus.TEMP },
    });
    // The stored type wins over the client-supplied one.
    expect(cloudinary.deleteFile).toHaveBeenCalledWith("asset-id", "video");
    expect(prisma.attachment.delete).toHaveBeenCalledWith({ where: { id: "attachment-1" } });
  });

  it("refuses to delete media that is already attached or unknown", async () => {
    prisma.attachment.findFirst.mockResolvedValue(null);

    await expect(
      service.deleteTemporaryAttachment({
        publicId: "someone-elses-post-image",
        attachmentType: AttachmentType.IMAGE,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(cloudinary.deleteFile).not.toHaveBeenCalled();
    expect(prisma.attachment.delete).not.toHaveBeenCalled();
  });

  it("wraps deletion failures with a public error", async () => {
    cloudinary.deleteFile.mockRejectedValue(new Error("provider unavailable"));

    await expect(
      service.deleteAttachment({ publicId: "asset-id", attachmentType: AttachmentType.IMAGE }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
