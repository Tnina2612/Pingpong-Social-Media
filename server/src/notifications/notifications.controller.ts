import { Controller, Get, Patch, Param, UseGuards } from "@nestjs/common";
import { NotificationsService } from "./notifications.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { GetUser } from "@libs/common/decorators/get-user.decorator";
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("Notifications")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @ApiOperation({ summary: "Get all notifications for the current user" })
  @ApiResponse({ status: 200, description: "List of notifications" })
  @Get()
  getNotifications(@GetUser("id") userId: string) {
    return this.notificationsService.getUserNotifications(userId);
  }

  @ApiOperation({ summary: "Get unread notifications count" })
  @Get("unread-count")
  getUnreadCount(@GetUser("id") userId: string) {
    return this.notificationsService.getUnreadCount(userId);
  }

  @ApiOperation({ summary: "Mark a single notification as read" })
  @Patch(":id/read")
  markAsRead(@GetUser("id") userId: string, @Param("id") id: string) {
    return this.notificationsService.markAsRead(userId, id);
  }

  @ApiOperation({ summary: "Mark all notifications as read" })
  @Patch("read-all")
  markAllAsRead(@GetUser("id") userId: string) {
    return this.notificationsService.markAllAsRead(userId);
  }
}
