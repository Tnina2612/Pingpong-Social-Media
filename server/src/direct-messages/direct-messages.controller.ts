import { GetUser } from "@libs/common/decorators";
import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "src/auth/guards";
import { DirectMessagesService } from "./direct-messages.service";
import { CreateDmDto, UpdateDmDto } from "./dto";

@ApiTags("Direct Messages")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("direct-messages")
export class DirectMessagesController {
  constructor(private readonly dmService: DirectMessagesService) {}

  // GET /api/direct-messages/conversations
  @ApiOperation({ summary: "Get all conversations for the current user" })
  @ApiResponse({
    status: 200,
    description: "List of conversations retrieved successfully",
  })
  @Get("conversations")
  getConversations(@GetUser("id") userId: string) {
    return this.dmService.getConversations(userId);
  }

  @ApiOperation({ summary: "Search for a direct-message recipient" })
  @Get("recipients")
  searchRecipients(@GetUser("id") userId: string, @Query("query") query = "") {
    return this.dmService.searchRecipients(userId, query);
  }

  // GET /api/direct-messages/conversations/:id/messages
  @ApiOperation({ summary: "Get messages in a conversation" })
  @ApiParam({
    name: "id",
    description: "Conversation ID",
    type: String,
  })
  @ApiQuery({
    name: "cursor",
    required: false,
    description: "ID of the oldest message already loaded; returns the page before it",
  })
  @ApiQuery({
    name: "limit",
    required: false,
    type: Number,
    description: "Page size (1-100, default 50)",
  })
  @ApiResponse({
    status: 200,
    description: "One page of messages, oldest first",
  })
  @Get("conversations/:id/messages")
  getMessages(
    @GetUser("id") userId: string,
    @Param("id") conversationId: string,
    @Query("cursor") cursor?: string,
    @Query("limit", new DefaultValuePipe(50), ParseIntPipe) limit = 50,
  ) {
    return this.dmService.getMessages(userId, conversationId, cursor, limit);
  }

  // POST /api/direct-messages
  @ApiOperation({ summary: "Send a direct message" })
  @ApiBody({ type: CreateDmDto })
  @ApiResponse({
    status: 201,
    description: "Direct message sent successfully",
  })
  @Post()
  create(@GetUser("id") userId: string, @Body() dto: CreateDmDto) {
    return this.dmService.create(userId, dto);
  }

  // PATCH /api/direct-messages/:id
  @ApiOperation({ summary: "Edit a direct message" })
  @ApiParam({
    name: "id",
    description: "Message ID",
    type: String,
  })
  @ApiBody({ type: UpdateDmDto })
  @ApiResponse({
    status: 200,
    description: "Direct message updated successfully",
  })
  @Patch(":id")
  update(@GetUser("id") userId: string, @Param("id") messageId: string, @Body() dto: UpdateDmDto) {
    return this.dmService.update(userId, messageId, dto);
  }

  // DELETE /api/direct-messages/:id
  @ApiOperation({ summary: "Delete a direct message" })
  @ApiParam({
    name: "id",
    description: "Message ID",
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: "Direct message deleted successfully",
  })
  @Delete(":id")
  delete(@GetUser("id") userId: string, @Param("id") messageId: string) {
    return this.dmService.delete(userId, messageId);
  }
}
