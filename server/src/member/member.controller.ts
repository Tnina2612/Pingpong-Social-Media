import { GetMember, RequirePermission } from "@libs/common/decorators";
import { ServerPermission } from "@libs/common/enums";
import { Controller, Delete, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard, ServerPermissionGuard } from "src/auth/guards";
import { MemberService } from "./member.service";

@ApiTags("Member")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("member")
export class MemberController {
  constructor(private readonly memberService: MemberService) {}

  @ApiOperation({
    summary: "Add a user to a server",
    description:
      "Adds a user as a member with the default role and notifies them. Requires KICK_MEMBERS permission (administrators always qualify).",
  })
  @ApiParam({
    name: "serverId",
    description: "ID of the server",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @ApiParam({
    name: "userId",
    description: "ID of the user to add",
    example: "550e8400-e29b-41d4-a716-446655440001",
  })
  @ApiResponse({ status: 201, description: "Member added successfully" })
  @ApiResponse({
    status: 403,
    description: "Insufficient permissions, the user is banned, or a block exists between you",
  })
  @ApiResponse({ status: 404, description: "Server or user not found" })
  @ApiResponse({ status: 409, description: "The user is already a member" })
  @ApiResponse({ status: 401, description: "Unauthorized - invalid or missing token" })
  // Moderators who can remove members can also add them; administrators always can.
  @RequirePermission(ServerPermission.KICK_MEMBERS)
  @UseGuards(ServerPermissionGuard)
  @Post(":serverId/members/:userId")
  addMember(
    @Param("serverId") serverId: string,
    @Param("userId") targetUserId: string,
    @GetMember() currentMember: any,
  ) {
    return this.memberService.addMember(serverId, targetUserId, currentMember);
  }

  @ApiOperation({
    summary: "Kick a member from server",
    description: "Removes a member from the server. Requires KICK_MEMBER permission.",
  })
  @ApiParam({
    name: "serverId",
    description: "ID of the server",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @ApiParam({
    name: "userId",
    description: "ID of the user to kick",
    example: "550e8400-e29b-41d4-a716-446655440001",
  })
  @ApiResponse({
    status: 200,
    description: "Member kicked successfully",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions (KICK_MEMBER required)",
  })
  @ApiResponse({
    status: 404,
    description: "Server or member not found",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - invalid or missing token",
  })
  @RequirePermission(ServerPermission.KICK_MEMBERS)
  @UseGuards(ServerPermissionGuard)
  @Delete(":serverId/members/:userId")
  kickMember(
    @Param("serverId") serverId: string,
    @Param("userId") targetUserId: string,
    @GetMember() currentMember: any,
  ) {
    return this.memberService.kickMember(serverId, targetUserId, currentMember);
  }

  @ApiOperation({ summary: "Assign a role to a member" })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @UseGuards(ServerPermissionGuard)
  @Post(":serverId/members/:userId/roles/:roleId")
  assignRole(
    @Param("serverId") serverId: string,
    @Param("userId") targetUserId: string,
    @Param("roleId") roleId: string,
    @GetMember() currentMember: any,
  ) {
    return this.memberService.assignRole(serverId, targetUserId, roleId, currentMember);
  }

  @ApiOperation({ summary: "Remove a role from a member" })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @UseGuards(ServerPermissionGuard)
  @Delete(":serverId/members/:userId/roles/:roleId")
  removeRole(
    @Param("serverId") serverId: string,
    @Param("userId") targetUserId: string,
    @Param("roleId") roleId: string,
    @GetMember() currentMember: any,
  ) {
    return this.memberService.removeRole(serverId, targetUserId, roleId, currentMember);
  }

  @ApiOperation({ summary: "Mute or unmute a member" })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @UseGuards(ServerPermissionGuard)
  @Post(":serverId/members/:userId/mute")
  toggleMute(
    @Param("serverId") serverId: string,
    @Param("userId") targetUserId: string,
    @GetMember() currentMember: any,
  ) {
    return this.memberService.toggleMute(serverId, targetUserId, currentMember);
  }

  @ApiOperation({ summary: "Ban a member" })
  @RequirePermission(ServerPermission.BAN_MEMBERS)
  @UseGuards(ServerPermissionGuard)
  @Post(":serverId/members/:userId/ban")
  banMember(
    @Param("serverId") serverId: string,
    @Param("userId") targetUserId: string,
    @GetMember() currentMember: any,
  ) {
    return this.memberService.banMember(serverId, targetUserId, currentMember);
  }
}
