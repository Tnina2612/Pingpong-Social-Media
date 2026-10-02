import { Module } from "@nestjs/common";
import { MessageModule } from "src/message/message.module";
import { DirectMessagesController } from "./direct-messages.controller";
import { DirectMessagesService } from "./direct-messages.service";

@Module({
  imports: [MessageModule],
  controllers: [DirectMessagesController],
  providers: [DirectMessagesService],
})
export class DirectMessagesModule {}
