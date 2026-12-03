import { Module, OnModuleInit } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { SentryGlobalFilter, SentryModule } from "@sentry/nestjs/setup";
import { AdminModule } from "./admin/admin.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthModule } from "./auth/auth.module";
import { ChannelModule } from "./channel/channel.module";
import { CloudinaryModule } from "./cloudinary/cloudinary.module";
import { CommentsModule } from "./comments/comments.module";
import { validateEnvironment } from "./config/environment.validation";
import { DirectMessagesModule } from "./direct-messages/direct-messages.module";
import { FeedModule } from "./feed/feed.module";
import { FriendshipsModule } from "./friendships/friendships.module";
import { HealthModule } from "./health/health.module";
import { LikesModule } from "./likes/likes.module";
import { MediasoupModule } from "./mediasoup/mediasoup.module";
import { MediasoupService } from "./mediasoup/mediasoup.service";
import { MemberModule } from "./member/member.module";
import { MessageModule } from "./message/message.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PostsModule } from "./posts/posts.module";
import { PrismaModule } from "./prisma/prisma.module";
import { RedisModule } from "./redis/redis.module";
import { RoleModule } from "./role/role.module";
import { SampleModule } from "./sample/sample.module";
import { ServerModule } from "./server/server.module";
import { SignalingModule } from "./signaling/signaling.module";
import { UploadModule } from "./upload/upload.module";
import { UsersModule } from "./users/users.module";

const nodeEnvironment = process.env.NODE_ENV || "development";

@Module({
  imports: [
    SentryModule.forRoot(),
    ConfigModule.forRoot({
      envFilePath: [`.env.${nodeEnvironment}.local`, `.env.${nodeEnvironment}`],
      isGlobal: true,
      validate: validateEnvironment,
    }),
    // Global rate limiting: 60 requests per 60-second window per IP
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 60,
      },
    ]),
    ScheduleModule.forRoot(),
    HealthModule,
    SampleModule,
    AdminModule,
    AuthModule,
    PrismaModule,
    UsersModule,
    RedisModule,
    FeedModule,
    CloudinaryModule,
    NotificationsModule,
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
  providers: [
    {
      provide: APP_FILTER,
      useClass: SentryGlobalFilter,
    },
    AppService,
    // Bind ThrottlerGuard globally to all HTTP routes
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements OnModuleInit {
  constructor(private media: MediasoupService) {}
  async onModuleInit() {
    await this.media.init();
  }
}
