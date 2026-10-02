import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateDmDto {
  @ApiProperty({ description: "ID of the user to message" })
  @IsNotEmpty()
  @IsString()
  receiverId: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  content?: string;
}
