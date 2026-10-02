import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { MediasoupModule } from "src/mediasoup/mediasoup.module";
import { SignalingGateway } from "./signaling.gateway";

@Module({
  imports: [
    MediasoupModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret:
          configService.get<string>("JWT_ACCESS_SECRET") || "your-secret-key-change-in-production",
        signOptions: {
          expiresIn: configService.get("JWT_ACCESS_EXPIRES_IN") || "7d",
        },
      }),
    }),
  ],
  providers: [SignalingGateway],
})
export class SignalingModule {}
