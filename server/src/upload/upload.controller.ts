import {
  Body,
  Controller,
  Delete,
  MaxFileSizeValidator,
  ParseFilePipe,
  Post,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards";
import { DeleteAttachmentDto } from "./dto";
import { UploadResponseDto } from "./response";
import { UploadService } from "./upload.service";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 10;

@ApiTags("Media Uploading")
@ApiBearerAuth()
@Controller("upload")
@UseGuards(JwtAuthGuard)
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  // POST /api/upload
  @ApiOperation({
    summary: "Upload media file",
    description:
      "Uploads an image or video file to Cloudinary. Supports PNG, JPEG, JPG, MP4, and MOV formats. Maximum file size is 10MB.",
  })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    description: "File to upload",
    schema: {
      type: "object",
      properties: {
        file: {
          type: "string",
          format: "binary",
          description: "Image or video file (PNG, JPEG, JPG, MP4, MOV)",
        },
      },
      required: ["file"],
    },
  })
  @ApiResponse({
    status: 201,
    description: "File uploaded successfully",
    type: UploadResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: "Invalid file - exceeds size limit or unsupported file type",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - invalid or missing token",
  })
  @Post()
  // Multer enforces the limit while streaming, so oversized uploads are rejected before they
  // are fully buffered in memory. 'file' is the field name in form-data.
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } }))
  async uploadAttachment(
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: MAX_UPLOAD_BYTES })],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.uploadService.uploadAttachment(file);
  }

  //POST api/upload/attachments
  @Post("attachments")
  @UseInterceptors(
    FilesInterceptor("files", MAX_ATTACHMENTS, {
      limits: { fileSize: MAX_UPLOAD_BYTES, files: MAX_ATTACHMENTS },
    }),
  )
  async uploadFiles(@UploadedFiles() files: Express.Multer.File[]) {
    return Promise.all(files.map((file) => this.uploadService.uploadAttachment(file)));
  }
  // DELETE /api/upload
  @ApiOperation({
    summary: "Delete media file",
    description:
      "Deletes an upload that has not been attached to a post, message, or server yet, using its public ID",
  })
  @ApiBody({
    description: "Public ID of the file to delete",
    type: DeleteAttachmentDto,
  })
  @ApiResponse({
    status: 200,
    description: "File deleted successfully",
  })
  @ApiResponse({
    status: 400,
    description: "Invalid publicId",
  })
  @ApiResponse({
    status: 404,
    description: "Upload not found or already attached",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - invalid or missing token",
  })
  @Delete()
  async deleteAttachment(@Body() dto: DeleteAttachmentDto) {
    return this.uploadService.deleteTemporaryAttachment(dto);
  }
}
