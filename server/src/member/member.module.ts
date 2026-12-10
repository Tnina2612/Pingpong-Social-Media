import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { MemberController } from "./member.controller";
import { MemberService } from "./member.service";

@Module({
  imports: [NotificationsModule],
  controllers: [MemberController],
  providers: [MemberService],
})
export class MemberModule {}
