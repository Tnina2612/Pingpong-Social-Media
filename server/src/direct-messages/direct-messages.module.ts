import { Module } from '@nestjs/common';
import { DirectMessagesController } from './direct-messages.controller';
import { DirectMessagesService } from './direct-messages.service';
import { MessageModule } from 'src/message/message.module';

@Module({
  imports: [MessageModule],
  controllers: [DirectMessagesController],
  providers: [DirectMessagesService]
})
export class DirectMessagesModule {}
