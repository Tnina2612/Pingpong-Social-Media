import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { FriendshipsController } from "./friendships.controller";
import { FriendshipsService } from "./friendships.service";

@Module({
  imports: [NotificationsModule],
  controllers: [FriendshipsController],
  providers: [FriendshipsService],
})
export class FriendshipsModule {}
