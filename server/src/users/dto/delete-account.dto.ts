import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class DeleteAccountDto {
  @ApiProperty({
    description: "Exact confirmation phrase shown by the client: DELETE @username",
    example: "DELETE @julianvance",
  })
  @IsString()
  @IsNotEmpty()
  confirmation: string;
}
