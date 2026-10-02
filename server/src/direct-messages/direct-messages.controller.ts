import { GetUser } from "@libs/common/decorators";
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "src/auth/guards";
import { DirectMessagesService } from "./direct-messages.service";
import { CreateDmDto, UpdateDmDto } from "./dto";

@ApiTags("Direct Messages")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("direct-messages")
export class DirectMessagesController {
  constructor(private readonly dmService: DirectMessagesService) {}

  @ApiOperation({ summary: "Get all conversations for the current user" })
  @Get("conversations")
  getConversations(@GetUser("id") userId: string) {
    return this.dmService.getConversations(userId);
  }

  @ApiOperation({ summary: "Get messages in a conversation" })
  @Get("conversations/:id/messages")
  getMessages(@GetUser("id") userId: string, @Param("id") conversationId: string) {
    return this.dmService.getMessages(userId, conversationId);
  }

  @ApiOperation({ summary: "Send a direct message" })
  @Post()
  create(@GetUser("id") userId: string, @Body() dto: CreateDmDto) {
    return this.dmService.create(userId, dto);
  }

  @ApiOperation({ summary: "Edit a direct message" })
  @Patch(":id")
  update(
    @GetUser("id") userId: string,
    @Param("id") messageId: string,
    @Body() dto: UpdateDmDto,
  ) {
    return this.dmService.update(userId, messageId, dto);
  }

  @ApiOperation({ summary: "Delete a direct message" })
  @Delete(":id")
  delete(@GetUser("id") userId: string, @Param("id") messageId: string) {
    return this.dmService.delete(userId, messageId);
  }
}
