import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, IsUrl, IsUUID, MaxLength } from "class-validator";

export class UpdateUserDto {
  @ApiProperty({ required: false, description: "User's display name" })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  username?: string;

  @ApiProperty({ required: false, description: "Short bio" })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  bio?: string;

  @ApiProperty({
    required: false,
    nullable: true,
    description: "URL to avatar image, or null to remove the current avatar",
  })
  @IsOptional()
  @IsUrl()
  avatar?: string | null;

  @ApiProperty({
    required: false,
    description:
      "ID of an image uploaded through POST /upload to use as the avatar. Takes precedence over avatar.",
  })
  @IsOptional()
  @IsUUID()
  avatarAttachmentId?: string;
}
