import { RequireGlobalRoles } from "@libs/common/decorators";
import { Body, Controller, Delete, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { GlobalRole } from "@prisma/client";
import { GlobalRolesGuard, JwtAuthGuard } from "src/auth/guards";
import { AdminService } from "./admin.service";

@ApiTags("Administrator")
@ApiBearerAuth()
@Controller("admin")
@UseGuards(JwtAuthGuard, GlobalRolesGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // GET /admin/users
  @ApiOperation({ summary: "Get all platform users" })
  @ApiResponse({ status: 200, description: "List of all users" })
  @Get("users")
  @RequireGlobalRoles(GlobalRole.MODERATOR, GlobalRole.SUPER_ADMIN)
  getAllPlatformUsers() {
    return this.adminService.getAllPlatformUsers();
  }

  // DELETE /admin/users/:userId/ban
  @ApiOperation({ summary: "Ban a user globally" })
  @ApiResponse({ status: 200, description: "User banned successfully" })
  @ApiResponse({ status: 404, description: "User not found" })
  @Delete("users/:userId/ban")
  @RequireGlobalRoles(GlobalRole.SUPER_ADMIN)
  banUserGlobally(@Param("userId") userId: string) {
    return this.adminService.banUserGlobally(userId);
  }

  // DELETE /admin/posts/:postId
  @ApiOperation({ summary: "Delete any post (moderation)" })
  @ApiResponse({ status: 200, description: "Post deleted" })
  @ApiResponse({ status: 404, description: "Post not found" })
  @Delete("posts/:postId")
  @RequireGlobalRoles(GlobalRole.MODERATOR, GlobalRole.SUPER_ADMIN)
  deleteAnyPost(@Param("postId") postId: string) {
    return this.adminService.deleteAnyPost(postId);
  }

  // GET /admin/stats
  @ApiOperation({ summary: "Get platform statistics" })
  @ApiResponse({ status: 200, description: "Platform stats" })
  @Get("stats")
  @RequireGlobalRoles(GlobalRole.MODERATOR, GlobalRole.SUPER_ADMIN)
  getStats() {
    return this.adminService.getStats();
  }

  // PATCH /admin/users/:userId/promote
  @ApiOperation({ summary: "Promote a user to MODERATOR or SUPER_ADMIN" })
  @ApiResponse({ status: 200, description: "User promoted" })
  @Patch("users/:userId/promote")
  @RequireGlobalRoles(GlobalRole.SUPER_ADMIN)
  promoteUser(@Param("userId") userId: string, @Body("role") role: "MODERATOR" | "SUPER_ADMIN") {
    return this.adminService.promoteUser(userId, role);
  }

  // PATCH /admin/users/:userId/demote
  @ApiOperation({ summary: "Demote a user back to USER" })
  @ApiResponse({ status: 200, description: "User demoted" })
  @Patch("users/:userId/demote")
  @RequireGlobalRoles(GlobalRole.SUPER_ADMIN)
  demoteUser(@Param("userId") userId: string) {
    return this.adminService.demoteUser(userId);
  }
}
