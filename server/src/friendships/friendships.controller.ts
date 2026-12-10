import { GetUser } from "@libs/common/decorators";
import { Controller, Delete, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "src/auth/guards";
import { FriendshipsService } from "./friendships.service";

@ApiTags("Friendships")
@Controller("friendships")
@UseGuards(JwtAuthGuard)
export class FriendshipsController {
  constructor(private readonly friendshipsService: FriendshipsService) {}

  @ApiOperation({ summary: "Send a friend request" })
  @Post("request/:id")
  sendRequest(@GetUser("id") userId: string, @Param("id") targetUserId: string) {
    return this.friendshipsService.sendRequest(userId, targetUserId);
  }

  @ApiOperation({ summary: "Accept a friend request" })
  @Post("accept/:id")
  acceptRequest(@GetUser("id") userId: string, @Param("id") targetUserId: string) {
    return this.friendshipsService.acceptRequest(userId, targetUserId);
  }

  @ApiOperation({ summary: "Reject a friend request" })
  @Post("reject/:id")
  rejectRequest(@GetUser("id") userId: string, @Param("id") targetUserId: string) {
    return this.friendshipsService.rejectRequest(userId, targetUserId);
  }

  @ApiOperation({ summary: "Cancel a friend request you sent" })
  @Delete("request/:id")
  cancelRequest(@GetUser("id") userId: string, @Param("id") targetUserId: string) {
    return this.friendshipsService.cancelRequest(userId, targetUserId);
  }

  @ApiOperation({ summary: "Remove a friend" })
  @Delete("remove/:id")
  removeFriend(@GetUser("id") userId: string, @Param("id") targetUserId: string) {
    return this.friendshipsService.removeFriend(userId, targetUserId);
  }

  @ApiOperation({ summary: "Block a user" })
  @Post("block/:id")
  blockUser(@GetUser("id") userId: string, @Param("id") targetUserId: string) {
    return this.friendshipsService.blockUser(userId, targetUserId);
  }

  @ApiOperation({ summary: "Unblock a user" })
  @Delete("unblock/:id")
  unblockUser(@GetUser("id") userId: string, @Param("id") targetUserId: string) {
    return this.friendshipsService.unblockUser(userId, targetUserId);
  }

  @ApiOperation({ summary: "List all accepted friends" })
  @Get("friends")
  listFriends(@GetUser("id") userId: string) {
    return this.friendshipsService.listFriends(userId);
  }

  @ApiOperation({ summary: "List incoming friend requests" })
  @Get("requests/incoming")
  listIncomingRequests(@GetUser("id") userId: string) {
    return this.friendshipsService.listIncomingRequests(userId);
  }

  @ApiOperation({ summary: "List outgoing friend requests" })
  @Get("requests/outgoing")
  listOutgoingRequests(@GetUser("id") userId: string) {
    return this.friendshipsService.listOutgoingRequests(userId);
  }

  @ApiOperation({ summary: "List users you have blocked" })
  @Get("blocked")
  listBlockedUsers(@GetUser("id") userId: string) {
    return this.friendshipsService.listBlockedUsers(userId);
  }
}
