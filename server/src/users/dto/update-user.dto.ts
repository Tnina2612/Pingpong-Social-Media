import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, IsUrl, MaxLength } from "class-validator";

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

  @ApiProperty({ required: false, description: "URL to avatar image" })
  @IsOptional()
  @IsUrl()
  avatar?: string;
}
