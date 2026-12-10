import { Module } from "@nestjs/common";
import { FeedModule } from "src/feed/feed.module";
import { NotificationsModule } from "src/notifications/notifications.module";
import { PrismaModule } from "src/prisma/prisma.module";
import { LikesController } from "./likes.controller";
import { LikesService } from "./likes.service";

@Module({
  imports: [PrismaModule, NotificationsModule, FeedModule],
  controllers: [LikesController],
  providers: [LikesService],
})
export class LikesModule {}
