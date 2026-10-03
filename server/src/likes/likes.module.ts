import { Module } from "@nestjs/common";
import { PrismaModule } from "src/prisma/prisma.module";
import { LikesController } from "./likes.controller";
import { LikesService } from "./likes.service";
import { NotificationsModule } from "src/notifications/notifications.module";

@Module({
  imports: [PrismaModule, NotificationsModule],
  controllers: [LikesController],
  providers: [LikesService],
})
export class LikesModule {}
