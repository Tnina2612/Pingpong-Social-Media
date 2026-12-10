import { Module } from "@nestjs/common";
import { FeedModule } from "src/feed/feed.module";
import { NotificationsModule } from "src/notifications/notifications.module";
import { PrismaModule } from "src/prisma/prisma.module";
import { CommentsController } from "./comments.controller";
import { CommentsService } from "./comments.service";

@Module({
  imports: [PrismaModule, NotificationsModule, FeedModule],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
