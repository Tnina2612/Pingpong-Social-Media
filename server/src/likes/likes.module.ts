import { Module } from "@nestjs/common";
import { NotificationsModule } from "src/notifications/notifications.module";
import { PrismaModule } from "src/prisma/prisma.module";
import { LikesController } from "./likes.controller";
import { LikesService } from "./likes.service";

@Module({
  imports: [PrismaModule, NotificationsModule],
  controllers: [LikesController],
  providers: [LikesService],
})
export class LikesModule {}
