import "./instrument";
import { setupSwagger } from "@libs/swagger";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import { AdminModule } from "./admin/admin.module";
import { AppModule } from "./app.module";
import { AuthModule } from "./auth/auth.module";
import { ChannelModule } from "./channel/channel.module";
import { CommentsModule } from "./comments/comments.module";
import { LikesModule } from "./likes/likes.module";
import { MemberModule } from "./member/member.module";
import { MessageModule } from "./message/message.module";
import { PostsModule } from "./posts/posts.module";
import { PrismaExceptionFilter } from "./prisma/prisma-exception.filter";
import { SampleModule } from "./sample/sample.module";
import { ServerModule } from "./server/server.module";
import { UploadModule } from "./upload/upload.module";

export function swaggerCustomScript(endpoint: string, tagOrder?: string[]) {
  return [bootstrap.toString(), `bootstrap("${endpoint}", ${JSON.stringify(tagOrder)})`];
}

/**
 * Express "trust proxy" setting. In production the API sits behind Caddy and Nginx, so the
 * client address is two hops back in X-Forwarded-For. Without this, rate limiting would see
 * every visitor as the proxy's address. Accepts a hop count, "true"/"false", or a list of
 * trusted addresses/subnets.
 */
const parseTrustProxy = (value?: string): boolean | number | string => {
  const normalized = value?.trim();
  if (!normalized || normalized === "false") return false;
  if (normalized === "true") return true;
  return /^\d+$/.test(normalized) ? Number(normalized) : normalized;
};

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const nodeEnv = configService.get("NODE_ENV");

  app.set("trust proxy", parseTrustProxy(configService.get<string>("TRUST_PROXY")));
  app.disable("x-powered-by");
  app.setGlobalPrefix("api");
  app.enableCors({
    origin: configService.get("CLIENT_URL")?.split(","),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new PrismaExceptionFilter());
  app.use(cookieParser());

  // Interactive API docs are public by default only outside production.
  const apiDocsEnabled =
    nodeEnv !== "production" || configService.get<string>("ENABLE_API_DOCS") === "true";
  if (apiDocsEnabled) setupApiDocs(app, configService.get<string>("SERVER_URL") ?? "/api");

  if (nodeEnv === "production") {
    app.enableShutdownHooks();
  }

  await app.listen(process.env.PORT ?? 3000);
}

function setupApiDocs(app: NestExpressApplication, apiEndpoint: string) {
  const config = new DocumentBuilder()
    .addServer(apiEndpoint)
    .setTitle("Pingpong v1 API Docs")
    .setVersion("1.0")
    .build();

  const { document, tags } = setupSwagger(app, config, {
    include: [
      SampleModule,
      AdminModule,
      AuthModule,
      PostsModule,
      CommentsModule,
      LikesModule,
      UploadModule,
      ServerModule,
      ChannelModule,
      MessageModule,
      MemberModule,
    ],
  });

  SwaggerModule.setup("/docs", app, document, {
    customSiteTitle: "Pingpong v1 API Docs",
    jsonDocumentUrl: "docs-json",
    yamlDocumentUrl: "docs-yaml",
    customJsStr: swaggerCustomScript(apiEndpoint, tags),
    useGlobalPrefix: true,
  });
}

bootstrap();
