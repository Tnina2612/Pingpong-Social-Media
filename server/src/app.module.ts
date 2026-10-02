import { Module, OnModuleInit } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { AdminModule } from "./admin/admin.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthModule } from "./auth/auth.module";
import { ChannelModule } from "./channel/channel.module";
import { CloudinaryModule } from "./cloudinary/cloudinary.module";
import { CommentsModule } from "./comments/comments.module";
import { DirectMessagesModule } from "./direct-messages/direct-messages.module";
import { FeedModule } from "./feed/feed.module";
import { FriendshipsModule } from "./friendships/friendships.module";
import { LikesModule } from "./likes/likes.module";
import { MediasoupModule } from "./mediasoup/mediasoup.module";
import { MediasoupService } from "./mediasoup/mediasoup.service";
import { MemberModule } from "./member/member.module";
import { MessageModule } from "./message/message.module";
import { PostsModule } from "./posts/posts.module";
import { PrismaModule } from "./prisma/prisma.module";
import { RedisModule } from "./redis/redis.module";
import { RoleModule } from "./role/role.module";
import { SampleModule } from "./sample/sample.module";
import { ServerModule } from "./server/server.module";
import { SignalingModule } from "./signaling/signaling.module";
import { UploadModule } from "./upload/upload.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: [".env", ".env.local"],
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    SampleModule,
    AdminModule,
    AuthModule,
    PrismaModule,
    UsersModule,
    RedisModule,
    FeedModule,
    CloudinaryModule,
    PostsModule,
    CommentsModule,
    LikesModule,
    UploadModule,
    ServerModule,
    ChannelModule,
    MessageModule,
    MemberModule,
    MediasoupModule,
    FriendshipsModule,
    DirectMessagesModule,
    RoleModule,
    SignalingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements OnModuleInit {
  constructor(private media: MediasoupService) {}
  async onModuleInit() {
    await this.media.init();
  }
}
