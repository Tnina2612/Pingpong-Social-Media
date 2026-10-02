import { GetUser, RequirePermission } from "@libs/common/decorators";
import { ServerPermission } from "@libs/common/enums";
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard, ServerPermissionGuard } from "src/auth/guards";
import { ChannelService } from "./channel.service";
import { CreateChannelDto, UpdateChannelDto } from "./dto";

@ApiTags("Channels")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ServerPermissionGuard)
@Controller("channels")
export class ChannelController {
  constructor(private readonly channelService: ChannelService) {}

  // POST /api/channels
  @ApiOperation({ summary: "Create a new channel in a server" })
  @ApiBody({ type: CreateChannelDto })
  @ApiResponse({
    status: 201,
    description: "Channel created successfully",
  })
  @ApiResponse({ status: 400, description: "Invalid input" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @RequirePermission(ServerPermission.MANAGE_CHANNELS)
  @Post()
  create(@GetUser("id") userId: string, @Body() dto: CreateChannelDto) {
    return this.channelService.create(userId, dto);
  }

  // GET /api/channels/:channelId
  @ApiOperation({ summary: "Get a specific channel by ID" })
  @ApiParam({ name: "channelId", description: "Channel ID" })
  @ApiResponse({
    status: 200,
    description: "Channel retrieved successfully",
  })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 403, description: "Forbidden - access denied" })
  @ApiResponse({ status: 404, description: "Channel not found" })
  @Get(":channelId")
  findById(@Param("channelId") channelId: string, @GetUser("id") userId: string) {
    return this.channelService.findById(channelId, userId);
  }

  // GET /api/channels/server/:serverId
  @ApiOperation({ summary: "Get all channels in a server" })
  @ApiParam({ name: "serverId", description: "Server ID" })
  @ApiResponse({
    status: 200,
    description: "Channels retrieved successfully",
  })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 404, description: "Server not found" })
  @Get("server/:serverId")
  findByServer(@Param("serverId") serverId: string, @GetUser("id") userId: string) {
    return this.channelService.findByServer(serverId, userId);
  }

  // DELETE /api/channels/:channelId
  @ApiOperation({ summary: "Delete a channel" })
  @ApiParam({ name: "channelId", description: "Channel ID" })
  @ApiResponse({
    status: 200,
    description: "Channel deleted successfully",
  })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 404, description: "Channel not found" })
  @RequirePermission(ServerPermission.MANAGE_CHANNELS)
  @Delete(":channelId")
  delete(@Param("channelId") channelId: string, @GetUser("id") userId: string) {
    return this.channelService.delete(channelId, userId);
  }

  // PATCH /api/channels/:channelId
  @ApiOperation({ summary: "Update a channel" })
  @ApiParam({ name: "channelId", description: "Channel ID" })
  @ApiBody({ type: UpdateChannelDto })
  @ApiResponse({ status: 200, description: "Channel updated successfully" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "Channel not found" })
  @RequirePermission(ServerPermission.MANAGE_CHANNELS)
  @Patch(":channelId")
  update(
    @Param("channelId") channelId: string,
    @GetUser("id") userId: string,
    @Body() updateChannelDto: UpdateChannelDto,
  ) {
    return this.channelService.update(channelId, userId, updateChannelDto);
  }
}
