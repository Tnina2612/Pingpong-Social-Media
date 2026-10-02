import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class ReactionDto {
  @ApiProperty({ description: "Reaction icon or emoji" })
  @IsNotEmpty()
  @IsString()
  icon: string;
}
