# Pingpong Social Media — Technical Interview Guide

> Evidence-based guide to the repository in this checkout. Paths are relative to the repository root. “Implemented” means the behavior is visible in source/configuration; a button or comment alone is not treated as proof that a complete product workflow exists. Where a recommendation goes beyond current code, it is labeled as a suggested improvement.

## Table of contents

1. [Project overview](#1-project-overview)
2. [Tech stack](#2-tech-stack)
3. [Architecture](#3-architecture)
4. [Codebase map](#4-codebase-map)
5. [Feature deep dives](#5-feature-deep-dives)
6. [Database and data model](#6-database-and-data-model)
7. [Backend APIs and security controls](#7-backend-apis-and-security-controls)
8. [Frontend structure and state](#8-frontend-structure-and-state)
9. [Security, reliability, and performance review](#9-security-reliability-and-performance-review)
10. [Development, tests, and deployment](#10-development-tests-and-deployment)
11. [Engineering decisions and trade-offs](#11-engineering-decisions-and-trade-offs)
12. [Interview introductions](#12-interview-introductions)
13. [End-to-end walkthrough](#13-end-to-end-walkthrough)
14. [Interview questions and model answers](#14-interview-questions-and-model-answers)
15. [Improvements and how to defend them](#15-improvements-and-how-to-defend-them)
16. [Rapid review sheet](#16-rapid-review-sheet)

## 1. Project overview

Pingpong is a social application that combines a personalized post feed with community-style chat. The repository supports account registration and login, profiles, friendships, posts and comments, media uploads, recommendations, notifications, direct messages, server/channel chat, and voice-channel signaling. The intended audience inferred from those workflows is people who want to share posts with friends and discover related posts while also chatting in topic-based communities. The repository does not define a formal product brief or user research, so treat that audience statement as an inference rather than a verified business requirement.

The central workflows are:

- A person registers with email/password, verifies an email OTP, signs in, and chooses initial interests. Google OAuth is also implemented.
- An authenticated user creates posts and may attach uploaded media. New posts begin as pending and are sent to a Python worker for moderation, tagging, and vector generation.
- The feed combines friend posts, vector/category recommendations, and community-trending posts. It ranks, mixes, and paginates candidates.
- People can send/accept friend requests, like/comment, view profiles, and receive notifications.
- Members create or join servers, use text/voice channels, exchange messages and reactions, and communicate through one-to-one direct messages.

The main entry points for verifying this overview are [`client/src/routes/route.ts`](client/src/routes/route.ts), [`server/src/app.module.ts`](server/src/app.module.ts), [`server/src/posts/posts.service.ts`](server/src/posts/posts.service.ts), [`server/src/feed/feed.service.ts`](server/src/feed/feed.service.ts), and [`server/prisma/schema.prisma`](server/prisma/schema.prisma).

### Product boundaries visible in code

- The feed’s visible “For You”/“Following” and topic controls are currently presentation controls in `client/src/app/private/homepage.tsx`; the displayed controls do not all have filtering handlers. The actual `/posts` endpoint returns the mixed feed.
- `CreatePostDto.content` is required and non-empty, even though the database model allows a string. A media-only post is therefore not accepted through the current DTO.
- Moderation uses model inference in the Python worker; it is automated classification, not a human review queue. Rejected posts store a reason in the database.
- Community detection creates Louvain clusters and placeholder names such as `Cluster 0`. Automatic natural-language naming is not implemented.
- The server exposes REST endpoints for chat message persistence and uses Socket.IO for events/signaling. Some feature areas are more complete than others; check the cited implementations before describing UI-level functionality.

## 2. Tech stack

| Area | Verified technologies | Role in this project |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite 7 | Single-page client, typed UI, development/build tooling. See `client/package.json`, `client/src/main.tsx`, `client/vite.config.ts`. |
| Routing and data | React Router 7, TanStack Query 5, Axios | Lazy route loading and loaders; server-state queries/mutations; HTTP with auth and refresh interceptors. |
| Client state and UI | Zustand 5, Tailwind CSS 4, Radix UI primitives, Framer Motion, Lucide, `react-hot-toast`, `input-otp`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css` | Auth/socket/voice stores, styling, primitives, animation, icons, feedback, OTP UI, utility class composition. Verify in `client/package.json` and `client/src/hooks/`. |
| Backend | Node.js 22 container, TypeScript, NestJS 11 | Modular HTTP API, dependency injection, guards, gateways, schedules. See `server/package.json`, `server/src/app.module.ts`. |
| API utilities | `class-validator`, `class-transformer`, Passport, `passport-jwt`, Google OAuth strategy, `@nestjs/swagger`, `@nestjs/throttler`, `@nestjs/schedule`, RxJS | DTO validation/transformation, authentication, API docs, rate limiting, scheduled work, Nest support. |
| Persistence | PostgreSQL, Prisma 7, `@prisma/adapter-pg`, `pg`, pgvector extension | Relational records and vector similarity. Prisma models live in `server/prisma/schema.prisma`; raw SQL is used for pgvector operations. |
| Cache and work queue | Redis 7, `ioredis`, Redis Streams | Feed sorted sets/session/exposure state, OTP/cooldowns, and asynchronous ML events. |
| Media | Cloudinary SDK, Multer/Express file upload | Store uploaded files remotely and keep attachment metadata in PostgreSQL. |
| Realtime | Socket.IO 4, `@nestjs/websockets`, mediasoup server/client | Chat and notification events, WebRTC signaling and media forwarding for voice/video channels. |
| ML worker | Python 3.14 target in CI, SQLAlchemy, psycopg2, `python-dotenv`, Redis client, PyTorch CPU, torchvision, Transformers, Sentence Transformers, NumPy, Pillow, NetworkX, python-louvain, Sentry SDK | Consume ML events, moderate/classify content, generate 384-dimensional embeddings, update user vectors, detect graph communities. See `ml-worker/requirements.txt`, `ml-worker/worker.py`, `ml-worker/cluster_users.py`. |
| Monitoring | Sentry for React, NestJS, Python worker | Error/performance telemetry and trace propagation for worker events. |
| Build/deploy | Docker multi-stage builds, Docker Compose, Nginx, Caddy, GitHub Actions, Biome | Local and production orchestration, static frontend serving/reverse proxy, TLS edge, CI checks and image publishing. |
| Tests | Jest, ts-jest, Supertest, Nest testing utilities, Playwright dependency | Server unit/e2e test infrastructure; current CI runs server unit tests and coverage, client build, Python compilation, and Compose configuration checks. Playwright is declared at root but no browser test workflow was found. |

`server/package.json` includes a `format` script that invokes Prettier even though root-level repository guidance names Biome as the primary formatter. When discussing formatting, explain that root Biome CI checks the project and that the server-local script is present; do not claim the local script is the canonical whole-repo formatter.

For completeness, the backend’s additional direct packages are `@nestjs/mapped-types` (DTO type reuse), `@nestjs/passport` and `passport` (Nest/Passport integration), `passport-jwt` and `passport-google-oauth20` (JWT and Google strategies), `@nestjs/platform-express` (HTTP/file upload adapter), `@nestjs/platform-socket.io` (Socket.IO gateway adapter), `@nestjs/config` (environment configuration), `@nestjs/schedule` (cron scheduling), `@nestjs/throttler` (rate limits), `@nestjs/swagger` (OpenAPI), `reflect-metadata` (decorator metadata), `rxjs` (Nest reactive primitives), `cookie-parser` (refresh cookie parsing), `dotenv` (environment loading), `streamifier` (stream conversion for media integration), `pg` and `@prisma/adapter-pg` (PostgreSQL driver/Prisma adapter), `bcrypt` (password/token hashing), and `nodemailer` (OTP/reset email). The server dev toolchain includes `@nestjs/cli`, `@nestjs/schematics`, `@nestjs/testing`, TypeScript, Jest, ts-jest, Supertest, ts-node, ts-loader, tsconfig-paths, tsx, source-map-support, and concurrently. The client build toolchain includes TypeScript, Vite, `@vitejs/plugin-react`, `@tailwindcss/vite`, `@sentry/vite-plugin`, and Node/React type packages. Root tooling includes Biome and Playwright. Package manifests are the authoritative direct-dependency lists.

## 3. Architecture

```mermaid
flowchart LR
    Browser[React client]
    Edge[Caddy TLS edge]
    Nginx[Nginx static site and proxy]
    API[NestJS API]
    PG[(PostgreSQL + pgvector)]
    Redis[(Redis cache and Streams)]
    Worker[Python ML worker]
    Cloud[Cloudinary]
    Socket[Socket.IO gateways]
    SFU[mediasoup SFU]
    Sentry[Sentry]

    Browser -->|HTTPS REST| Edge --> Nginx --> API
    Browser <-->|Socket.IO| Edge
    Browser -->|WebRTC media| SFU
    API <--> PG
    API <--> Redis
    API -->|upload/delete| Cloud
    API -->|ML events| Redis
    Redis -->|consumer group| Worker
    Worker <--> PG
    Worker --> Redis
    API --> Socket
    API -. telemetry .-> Sentry
    Browser -. telemetry .-> Sentry
    Worker -. telemetry .-> Sentry
```

The production Compose file defines Caddy, client, backend, PostgreSQL, Redis, ML worker, and a one-shot migration container (`docker-compose.prod.yml`). Nginx serves the built frontend, proxies `/api` and `/socket.io/` to the backend, and falls back to `index.html` for client-side routes (`client/nginx.conf`). Voice media is sent through mediasoup/WebRTC and requires the configured media port range; it is not carried inside ordinary REST requests.

### Module responsibilities

- `AppModule` composes feature modules, global configuration, schedule, throttling, and Sentry’s global filter. It initializes `MediasoupService` at module startup (`server/src/app.module.ts`).
- Feature modules keep controllers thin and place database/business operations in services: e.g. `PostsController` → `PostsService`, `MessageController` → `MessageService`.
- `PrismaService` extends `PrismaClient` with the Prisma PostgreSQL adapter and connects during module initialization (`server/src/prisma/prisma.service.ts`).
- Redis is registered as a global Nest provider in `server/src/redis/redis.module.ts` and injected by token `REDIS`.
- `ml-worker/worker.py` is a separate long-running process. Nest services enqueue stream events instead of importing model libraries or waiting for inference in request handlers.

### Patterns to explain

- **Module/service/controller separation:** Nest controllers map HTTP input and identity to service methods; services own validation beyond DTO shape, authorization rules, persistence, and side effects.
- **Repository/data mapper:** Prisma models and generated client calls are the persistence boundary. A few pgvector statements use parameterized `$queryRaw` because Prisma’s generated API does not express this vector distance operation directly.
- **Ports by protocol:** HTTP handles CRUD and queries; Socket.IO handles low-latency events; Redis Streams decouple ML work; WebRTC transports media.
- **Cache-aside / fan-out:** Feed candidates are materialized into Redis sorted sets and rebuilt from PostgreSQL on cache miss.
- **Background consumer:** Python reads typed events from Redis Streams and performs inference or graph work.

## 4. Codebase map

| Path | Responsibility |
| --- | --- |
| `client/src/app/` | Route-level public pages and authenticated feed/profile/chat/settings pages. |
| `client/src/components/` | Reusable auth, chat, direct-message, homepage, profile, and UI components. |
| `client/src/services/` | React Query hooks for HTTP reads/mutations. |
| `client/src/hooks/` | Zustand stores and app hooks for authentication, sockets, voice, and chat. |
| `client/src/routes/route.ts` | Lazy routes and auth/onboarding guards. |
| `client/src/lib/api-client.ts` | Axios instance, bearer token, refresh coordination. |
| `server/src/` | Nest modules, controllers, services, DTOs, guards, gateways. |
| `server/libs/common/` | Shared decorators and permission enums. |
| `server/prisma/` | Schema, migrations, and seed script. |
| `ml-worker/` | Redis Stream consumer, ML/embedding/community jobs, seed/backfill scripts. |
| `.github/workflows/` | Lint/format and CI checks, plus Docker image publishing. |
| `docker-compose.yml`, `docker-compose.prod.yml` | Development and production service topology. |
| `deploy/Caddyfile`, `client/nginx.conf` | TLS/reverse proxy and frontend/API/socket proxy rules. |
| `scripts/dev.sh`, `scripts/prod.sh` | Convenience orchestration and setup scripts. |
| `docs/` | Deployment notes, current status and privacy/terms review notes. Useful context, but implementation evidence comes from source. |

Important backend feature directories include `auth`, `posts`, `feed`, `comments`, `likes`, `users`, `friendships`, `notifications`, `upload`, `server`, `channel`, `member`, `role`, `message`, `direct-messages`, `signaling`, `mediasoup`, `cloudinary`, `mail`, `prisma`, and `redis`.

## 5. Feature deep dives

### 5.1 Authentication and onboarding

**Registration/login path:** `client/src/components/authentication/signup-form.tsx` calls `useRegister` in `client/src/services/auth/register.ts`, which posts to `/auth/register`. `AuthController.register` delegates to `AuthService.register`. The service checks email existence, bcrypt-hashes the password and generated OTP, stores OTP hash in Redis with a 5-minute expiry, creates the user, and emails the one-time code. `verify-otp` increments a Redis attempt counter, compares the OTP hash, activates the account, then deletes OTP and counter. Login checks activation and bcrypt password, signs an access token and refresh token, hashes the refresh token in the User row, returns the access token, and puts refresh token in an HttpOnly cookie (`server/src/auth/auth.service.ts`, `auth.controller.ts`).

```ts
// AuthService.signToken (simplified from server/src/auth/auth.service.ts)
const [accessToken, refreshToken] = await Promise.all([
  this.jwt.signAsync(payload),
  this.jwt.signAsync(payload, { secret: refreshSecret, expiresIn: refreshExpiry }),
]);
await this.updateRefreshToken(userId, refreshToken); // stores bcrypt hash
```

The refresh strategy extracts the cookie, verifies it, and `AuthService.refreshToken` compares it with the saved hash before rotating both tokens. `POST /api/auth/logout` clears the database refresh hash and cookie. Google OAuth starts at `/auth/google`; `GoogleStrategy` resolves the provider identity; the callback issues a short-lived opaque code in Redis, redirects to the browser, and `/auth/oauth/exchange` exchanges the code for normal app tokens. Inspect `AuthService.createGoogleOAuthCode`, `exchangeGoogleOAuthCode`, `server/src/auth/strategies/google.strategy.ts`, and `client/src/components/authentication/oauth-callback.tsx`.

On successful login, `useLogin` saves the user and access token in the Zustand persisted auth store, connects Socket.IO, and navigates based on `hasCompletedOnboarding`. Onboarding saves selected topics through `POST /api/users/onboarding/interests`; the service stores categories and queues `INIT_USER_VECTOR` (`server/src/users/users.service.ts`). The route loaders in `client/src/routes/route.ts` redirect users based on auth and onboarding state.

**Interview caveat:** the browser persists the access token in localStorage via `zustand/persist`; this is convenient across reloads but makes token theft through an XSS bug more consequential. The refresh token is HttpOnly and scoped to `/api/auth/refresh`, which reduces JavaScript access to the longer-lived credential.

### 5.2 Post creation, media, and moderation

1. The client uploads files first using `client/src/services/homepage/upload.ts` and `/api/upload`; `UploadController` applies a 10 MB limit to the single-file route. `UploadService.uploadAttachment` sends the file to Cloudinary and creates an `Attachment` with `TEMP` status.
2. The composer calls `useCreatePost` (`client/src/services/homepage/post.ts`). The request contains content and attachment IDs, not arbitrary Cloudinary metadata.
3. `PostsService.create` opens a Prisma transaction, creates a `PENDING` post, confirms every referenced attachment exists in `TEMP`, and atomically associates them to the post with status `USED`.
4. The service sends `PROCESS_NEW_POST` on Redis Stream `ml-stream`, passing content and image URLs. Friend-feed fan-out is started without awaiting completion so feed materialization does not hold up the HTTP response.
5. The Python worker classifies toxic text and explicit images, rejects above configured thresholds, otherwise generates an embedding and category tags, then updates post status to `PUBLISHED` and stores its vector. Rejected posts get `REJECTED` plus a moderation reason.

Evidence: `server/src/upload/upload.controller.ts`, `server/src/upload/upload.service.ts`, `server/src/posts/posts.service.ts` (`create`, `enqueueMlJob`), `ml-worker/worker.py` (`process_new_post`), and `server/prisma/schema.prisma` (`Post.status`, `moderationReason`, `Attachment.status`).

**Important limitation:** DB creation and Redis enqueue are not one atomic transaction. If the DB commit succeeds and `XADD` fails, a pending post can be stranded. A transactional outbox or retryable reconciliation job would close this reliability gap. The worker also performs external model downloads/inference and direct SQL updates, so that path has separate operational failure modes.

### 5.3 Feed generation and ranking

`useGetAllPosts` in `client/src/services/homepage/post.ts` uses `useInfiniteQuery`, requests `/api/posts?page=…&sessionId=…`, and fetches another page when the scroll sentinel intersects. A refresh rotates the session ID so a new ranking can be constructed.

`PostsController.getFeed` calls `PostsService.getFeed`, which delegates to `FeedService.generateMixedFeed`. The mixed feed runs friend, vector/category, and community candidate retrieval concurrently with `Promise.all`:

- **Friend candidates:** `getRedisFeed` reads a user’s Redis sorted set. On a first-page cache miss, `buildFeedOnTheFly` queries recent published posts by accepted friends and the user, then populates Redis. `pushPostToFriends` pre-fans out newly created post IDs to accepted friends.
- **Vector recommendations:** `getVectorRecommendations` reads the user’s 384-dimensional `interestVector` and uses pgvector cosine distance (`<=>`) against published post vectors. If a user has no vector or no vector candidates, it falls back to selected categories.
- **Community candidates:** `getCommunityTrending` finds recent posts from users assigned to the same Louvain community, ordered by likes and then recency.
- **Ranking and mix:** `scoreAndSort` deduplicates candidates and scores source, freshness/activity, engagement, media, recommendation confidence, and deterministic session jitter. `buildDiversifiedPage` reserves up to 8 recommendation, 8 friend, and 4 community slots before filling remaining spaces.
- **Session behavior:** Redis tracks session-seen post IDs, page results, and recently exposed posts, preferring unseen items and reusing relevant items when the fresh pool is too small. Session ID validation is in `normalizeSessionId`.

Relevant code: `server/src/feed/feed.service.ts` methods `getRedisFeed`, `getVectorRecommendations`, `getCategoryBasedRecommendations`, `getCommunityTrending`, `scoreAndSort`, `buildDiversifiedPage`, `getCachedSessionPage`, `trackFeedPage`, and `generateMixedFeed`. SQL uses Prisma tagged-template `$queryRaw`, which parameterizes interpolated values.

The actual score is a hand-tuned heuristic, not a trained ranking model. The repository also defines `FRIENDS_ONLY`, `AI_FIRST`, and `COMMUNITY_FIRST` strategies in `generateFeedByStrategy`. `FeedConfigService` can deterministically assign a strategy from environment weights, but no production call path currently uses it: `PostsService.getFeed` invokes `generateMixedFeed` directly. Describe the strategy/assignment code as present but not wired into the `/posts` request path.

### 5.4 Like, comment, and personalization feedback

`POST /api/likes` calls `LikesService.toggleLike`, which creates/deletes a like and can create a notification. `POST /api/comments` calls `CommentsService.create`; nested replies are represented by `Comment.parentId`, and post comments/replies have separate read endpoints. The client hooks live in `client/src/services/homepage/like.ts` and `comment.ts` and use Query cache invalidation/optimistic updates as implemented there.

`POST /api/interactions` accepts `LIKE`, `COMMENT`, or `DWELL`, maps them to weights `1.0`, `1.5`, and `0.3`, and enqueues `UPDATE_USER_VECTOR`. In `ml-worker/worker.py`, `update_user_vector` blends the current interest vector toward the interacted post vector with a learning rate and temporal decay, then normalizes it. Important nuance: the explicit `interactions` endpoint is the mechanism for these weights; do not assume every like/comment automatically triggers vector learning unless the corresponding client flow calls it.

### 5.5 Friendships, profiles, and notifications

`Friendship` is directional in storage (`requesterId`, `receiverId`) but the service treats accepted edges as undirected for lists/feed sources. The service implements request, accept, reject, remove, block, unblock, and incoming/outgoing/friend lists (`server/src/friendships/friendships.service.ts`).

`UsersService` supports current and other user profiles/posts, profile updates, deletion, onboarding interests, and explicit account cleanup/ownership handling. `NotificationsService.createNotification` persists notifications and sends them through `NotificationsGateway`; the gateway authenticates Socket.IO clients with JWT and joins each socket to the user-ID room. `client/src/components/homepage/notifications-dropdown.tsx` renders notifications and calls the notification hooks.

The notification schema currently includes friend request/accept, post like/comment, and guild invite types. Do not imply every event type is triggered from every feature; follow each service call site.

### 5.6 Servers, channels, messages, and direct messages

Servers belong to an owner and contain channels, members, roles, and bans. `ServerPermissionGuard` and `WsServerPermissionGuard` derive membership/role permissions from a bitmask (`server/src/auth/guards/`, `server/libs/common/enums/server-permissions.enum.ts`). REST routes create/list/join/update/delete servers, manage channels and member roles, and persist messages.

`MessageService.create` checks that the channel exists, the user is a member, and the member is not muted. It checks reply targets belong to the same channel, creates the message and claims any TEMP attachments in a Prisma transaction, then broadcasts `send-message` to the channel room. `findByChannel` verifies membership, retrieves 20 messages using an ID cursor, orders newest-first in SQL, then reverses them for display. Update/delete/reaction methods apply ownership or permission checks in the service.

`MessageGateway` authenticates its Socket.IO connection from `handshake.auth.token`. It has join/leave channel, typing, pin, and DM conversation room events. Joining a DM room verifies the user is one of the two conversation participants. Direct message persistence is REST-based in `DirectMessagesService`; create/update/delete then emits to the conversation room. The client uses `useSocketStore`, `ChatWindow`, and the `services/chat` hooks.

### 5.7 Voice/video channel signaling

`SignalingGateway` is a `/signaling` namespace. It authenticates the socket, checks server membership and channel type on `join-sfu`, sets up mediasoup room state, returns router RTP capabilities and existing producers, and supports transport creation, DTLS connection, produce, consume, mute, and leave operations. `MediasoupService.init` creates a worker/router with Opus and VP8/VP9/H264 codecs; `createTransport` uses configured listen/announced IP and TCP/UDP port range. Browser-side flow is in `client/src/utils/signaling.ts` and state in `client/src/hooks/useVoiceStore.ts`.

mediasoup acts as an SFU: a publisher sends media to the server once, and the server forwards streams to subscribed peers. This avoids full peer-to-peer mesh upload growth, at the cost of server bandwidth and media infrastructure. The exact supported production behavior depends on valid public announced address, firewall rules, and client network conditions (`docs/deployment.md`).

## 6. Database and data model

The source of truth is `server/prisma/schema.prisma`; migrations are under `server/prisma/migrations/`. PostgreSQL uses Prisma’s client for ordinary relational work and the `vector` extension for pgvector fields.

| Entity | Key relationships and purpose |
| --- | --- |
| `User` | Identity/auth/profile, global role, friendships, posts, likes/comments, memberships, OAuth, DMs, notifications, selected categories, pgvector interest vector, community assignment. |
| `OAuthAccount` | Provider identity unique by `(provider, providerAccountId)`; cascades with user. |
| `Friendship` | Requester/receiver user relations and status; unique directional pair. Accepted rows are read as undirected connections by service logic. |
| `Post` | Author, attachments, comments, likes, notifications, categories, content vector, moderation status/reason. |
| `Category` | Unique category name, many-to-many with posts. |
| `Comment` | Author and post; self-relation supports nested replies; can have likes/media URLs. |
| `Like` | User plus optional post or comment target; unique per user/target. Schema comment notes XOR is enforced in service logic rather than as a DB check. |
| `Community` | Louvain cluster ID/name, users, optional theme vector. |
| `Server`, `Channel`, `Member`, `Role`, `ServerBan` | Community chat hierarchy and membership/authorization. `Member` unique on user/server; role permissions stored as an integer bitmask. |
| `Message`, `ReactionGroup`, `ReactionUser`, `Attachment` | Channel messages, replies, attachments, emoji aggregates and users. Messages indexed by channel/time. |
| `Conversation`, `DirectMessage` | Two-user DM container, messages indexed by conversation/time. `Conversation` has unique `(userOneId, userTwoId)`; service lookup also checks reversed ordering. |
| `Notification` | Recipient, optional issuer/post, type/read status; index by recipient/time. |

### Data modeling points to discuss

- UUID string primary keys simplify identifying entities across services/events.
- Foreign keys and `onDelete` policies preserve referential integrity; cascades clean up posts/comments/likes in several user deletion paths.
- Unique constraints protect common duplicate operations. For a DM conversation, the unique pair is order-sensitive; service code first searches both pair orderings before creating.
- `Attachment.status` and the attachment FK implement a temporary-upload claim lifecycle (`TEMP` → `USED`). The post/message transaction verifies that all requested attachments are available before association.
- `Unsupported("vector(384)")` avoids pretending Prisma has native vector semantics. Raw SQL is used for retrieval/update. Embedding model in `ml-worker/worker.py` is `all-MiniLM-L6-v2`; the schema comment and worker use 384 dimensions.
- The schema has migrations for initial data, OAuth, DMs, bans, and notifications. For interview claims about a particular migration’s SQL, open that migration rather than infer from model history.

```prisma
model Post {
  id              String     @id @default(uuid())
  authorId        String
  content         String
  contentVector   Unsupported("vector(384)")?
  status          PostStatus @default(PENDING)
  moderationReason String?
  // relation fields omitted here for brevity
}
```

## 7. Backend APIs and security controls

All HTTP routes have the global `/api` prefix (`server/src/main.ts`). Swagger is set up at `/api/docs` and includes selected modules. DTO validation is global: `transform: true`, `whitelist: true`, and `forbidNonWhitelisted: true`. This rejects unexpected request fields and strips no validated fields silently.

### Main HTTP route groups

| Controller | Routes (method + path after `/api`) | Auth/access notes |
| --- | --- | --- |
| `AuthController` | `POST /auth/register`, `/login`, `/refresh`, `/logout`, `/verify-otp`, `/resend-otp`, `/request-reset-password`, `/reset-password`, `/oauth/exchange`; `GET /auth/google`, `/google/callback` | Login/register class throttled; refresh guard; logout JWT guard; credential flows validate DTOs. |
| `PostsController` | `GET /posts` (page/sessionId), `POST /posts`, `GET /posts/:postId`, `DELETE /posts/:postId` | JWT required; delete only author in service. |
| `CommentsController` | `POST /comments`, `GET /comments/post/:postId`, `GET /comments/:commentId/replies` | JWT required. |
| `LikesController` | `POST /likes` | JWT required; target validation/toggle in service. |
| `InteractionsController` | `POST /interactions` | JWT required; queues personalization work. |
| `UsersController` | `POST /users/onboarding/interests`, `GET /users/me`, `GET /users/me/posts`, `PATCH /users/me`, `DELETE /users/me`, `GET /users/:id`, `GET /users/:id/posts` | JWT required; account deletion requires confirmation phrase. |
| `FriendshipsController` | `POST /friendships/request/:id`, `/accept/:id`, `/reject/:id`, `/block/:id`; `DELETE /remove/:id`, `/unblock/:id`; `GET /friends`, `/requests/incoming`, `/requests/outgoing` | JWT required. |
| `UploadController` | `POST /upload`, `POST /upload/attachments`, `DELETE /upload` | JWT required; single upload path applies 10 MB limit. |
| `ServerController` | `POST /servers`, `GET /servers`, `GET /servers/:serverId`, `PATCH/DELETE /servers/:serverId`, `POST /servers/join` | JWT + server permission guard; update/delete require permissions. |
| `ChannelController` | `POST /channels`, `GET /channels/:channelId`, `GET /channels/server/:serverId`, `PATCH/DELETE /channels/:channelId` | JWT + server permission guard; management routes require manage-channel permission. |
| `MessageController` | `POST /messages`, `GET /messages/:channelId`, `PATCH/DELETE /messages/:messageId`, `POST /messages/:messageId/reactions` | JWT + server permission guard; send-message permission on create. Service checks membership/ownership/mute. |
| `DirectMessagesController` | `GET /direct-messages/conversations`, `/recipients`, `/conversations/:id/messages`; `POST /direct-messages`; `PATCH/DELETE /direct-messages/:id` | JWT; service confirms conversation membership and sender ownership. |
| `NotificationsController` | `GET /notifications`, `/unread-count`; `PATCH /:id/read`, `/read-all` | JWT; service scopes by recipient. |
| `RoleController` | `POST/GET /servers/:serverId/roles`, `PATCH/DELETE /servers/:serverId/roles/:roleId` | JWT + server permission guard; mutations require manage-server permission. |
| `MemberController` | `DELETE /member/:serverId/members/:userId`; `POST/DELETE /member/:serverId/members/:userId/roles/:roleId`; `POST /member/:serverId/members/:userId/mute`; `POST /member/:serverId/members/:userId/ban` | JWT and per-route server permissions. |
| `AdminController` | `GET /admin/users`, `/admin/stats`; `DELETE /admin/users/:userId/ban`, `/admin/posts/:postId`; `PATCH /admin/users/:userId/promote`, `/demote` | JWT + global role guard; moderator/super-admin restrictions vary by action. |
| `SampleController` | `GET /sample?name=…` | Public sample endpoint. |

This list is based on controller decorators in `server/src/**/**.controller.ts`; consult those files for body/query contracts, status codes, and Swagger descriptions.

### Authentication/authorization

- `JwtAuthGuard` protects private routes; `JwtStrategy` validates bearer access tokens and attaches the user payload.
- Refresh tokens are stored as bcrypt hashes in `User.refreshToken`; only the cookie is sent to the refresh endpoint.
- Global request throttling is 60 requests per 60 seconds per IP via `ThrottlerModule`; auth controller overrides to 10 per minute. Password reset and OTP verification have Redis attempt counters/cooldowns.
- `ServerPermissionGuard` and `WsServerPermissionGuard` are resource-level permission checks, separate from global roles. Permissions are bit flags in `ServerPermission`.
- `ValidationPipe` plus DTO decorators enforce field/type/enum/length constraints. Example: `RegisterDto` validates email, non-empty username, and minimum 8-character password; `TrackInteractionDto` validates UUID and enum.
- CORS allows configured `CLIENT_URL` origin(s) and credentials. Refresh cookie uses `httpOnly`, production `secure`, `sameSite: "strict"`, and a narrow path.
- `PrismaExceptionFilter` maps uniqueness error P2002 to HTTP conflict; Sentry’s global filter handles uncaught exceptions.

These are controls visible in code, not a full security certification. See the review below for gaps and verification work.

## 8. Frontend structure and state

`client/src/main.tsx` creates the React root, QueryClient, toaster, and router under `StrictMode`. `client/src/routes/route.ts` lazy-loads pages and applies auth/onboarding/email loaders. `client/src/App.tsx` and `client/src/app/private/homelayout.tsx` provide the outer route/layout composition.

### State ownership

- **Server data:** TanStack Query hooks under `client/src/services/` query the API, cache results, run mutations, and invalidate relevant keys.
- **Auth/session:** `useAuthUser` in `client/src/hooks/useAuthUser.ts` persists user/access token to localStorage; temporary OTP state is not persisted by `partialize`.
- **Socket lifecycle:** `useSocketStore` maintains the main and `/signaling` sockets and passes the access token in Socket.IO handshake auth.
- **Transient voice state:** `useVoiceStore` tracks active channel, participants, streams, and active speakers. `useChatStore` tracks selected channel.
- **Component state:** dialogs/forms and local interaction state generally use React `useState`.

The Axios client in `client/src/lib/api-client.ts` adds `Authorization: Bearer …`; on 401 it refreshes once, queues concurrent failed requests while a refresh is in flight, retries them, and clears auth/redirects if refresh fails. The refresh call uses a separate Axios request with credentials to avoid recursively entering the interceptor.

### Feed UI path

`HomePage` calls `useGetAllPosts`, renders loading/error/empty states, deduplicates posts across pages, and uses an `IntersectionObserver` with a 320px root margin to prefetch. The query uses `keepPreviousData`, 30-second stale time, and an explicit session ID. `Post` and `CreatePost` render post actions and open the composer; related hooks call `services/homepage/*`.

### Styling/build

Tailwind CSS v4 is integrated through `@tailwindcss/vite`; `client/src/index.css` contains the Tailwind import/theme. Vite loads env from `client/src/config`, aliases `@` to `src`, and conditionally uploads sourcemaps to Sentry when all Sentry build credentials are present (`client/vite.config.ts`).

## 9. Security, reliability, and performance review

This section separates **existing controls** from **review findings**. Findings are code-based risk observations, not proof of exploitation.

### Existing controls

- Bcrypt password, OTP, and refresh-token hashing (`AuthService`).
- HttpOnly refresh cookie and token rotation.
- Request DTO validation, unknown-field rejection, auth guards, resource permission guards, OTP throttles/cooldowns.
- Parameterized Prisma tagged SQL for pgvector query interpolation.
- Attachment ownership lifecycle, message membership/mute checks, sender ownership checks for message/DM editing.
- Redis pipelines for batched feed fan-out and session writes; feed/session TTLs and caps.
- CORS origin allowlist configured from environment; non-root users in Docker images; production app processes run with minimal package installation for server.
- Sentry initialization in client, server, and Python worker; trace fields included with Redis stream events (`server/src/redis/sentry-trace.ts`).

### Risks and improvements to discuss

| Observation from source | Why it matters | Practical improvement |
| --- | --- | --- |
| Access token is persisted in localStorage (`useAuthUser`) | XSS can read a bearer token. | Consider short-lived access token in memory plus refresh-cookie bootstrap, strict CSP, dependency/content security review. Assess UX and cross-tab behavior. |
| `SignalingGateway.produce` accepts `channelId` and looks up a room, but unlike `joinSfu` does not repeat membership/channel/room ownership checks in the shown method. `createTransport` is only authenticated. | A valid authenticated socket may be able to create resources or publish against room IDs without equivalent authorization. | Bind transports/producers to a validated room in server-side socket state; require prior authorized join; validate membership/channel on every media action; test negative cases. |
| `MessageGateway` typing handlers broadcast to the supplied room ID without an explicit membership lookup in those handlers. | Room IDs are client-supplied; event authorization depends on Socket.IO room membership and the client being joined correctly. | Require server-side room membership/authorization for typing, or derive the active channel from trusted socket state. |
| `UploadController.uploadFiles` uses `FilesInterceptor` with a file-count cap but verify whether every route has per-file size/type validators; the single-file route has only a size validator despite its Swagger description listing formats. | Upload validation policy may differ between routes; MIME metadata can be spoofed. | Enforce server-side MIME/signature and size limits consistently; consider quotas, ownership checks on delete, and malware scanning if threat model requires it. |
| Post DB write and Redis ML enqueue are separate operations. | Queue outage after DB commit can leave a pending post unprocessed. | Transactional outbox, retry policy, dead-letter handling, and admin visibility for stuck jobs. |
| ML worker uses Redis consumer groups; inspect acknowledgment/reclaim paths in `worker.py` before claiming at-least-once processing guarantees. | Worker crash semantics and duplicate delivery affect status/vector updates. | Make each event idempotent, reclaim pending entries, ack only after transaction success, and monitor lag/dead letters. |
| `MessageService.create` emits a Socket.IO event from inside the Prisma transaction callback. | Event could be observed before the transaction commits or sent even if commit later fails. | Commit first, then emit; use outbox for durable delivery if message event loss/ordering is important. |
| Sentry records app telemetry and feedback is connected in settings; data fields/configuration need production review. | Exception/event payloads can contain personal or message data. | Scrub sensitive fields, set retention/access rules, test DSN environments, and document telemetry collection. |
| Feed ranking is heuristic and engagement-heavy; vector query uses offset pagination and has no visible ANN index in the Prisma schema. | Large tables can increase ranking latency; likes/comments can bias popular content. | Measure query plans, add vector index if supported and tuned, cursor/keyset strategies, freshness/fairness constraints, explicit quality metrics and experiments. |
| Redis is used for both ephemeral state and asynchronous work. The worker acknowledges a stream entry after successful processing, but no pending-entry reclaim/claim loop is visible in `worker.py`. | A cache flush or memory pressure can affect OTP/session/feed plus ML queue data; a worker crash may leave pending work unclaimed by a new consumer. | Separate Redis deployments/eviction policies or segregate streams and volatile keys; configure persistence, reclaim pending entries, and monitor queue lag/dead letters. |

Before presenting these as confirmed vulnerabilities, frame them as review findings that require threat-model and runtime validation. In particular, the broad behavior of guards, network policy, and Socket.IO adapters should be tested in a running deployment.

### Performance techniques already present

- Feed source retrieval runs concurrently; feed and interaction writes use Redis pipelines.
- Feed pages are 20 items; candidates are fetched in batches and hydrated in one Prisma query per source.
- Redis sorted sets store friend-feed IDs ordered by creation timestamp; per-user list caps and TTLs bound cache growth.
- Session result pages are cached to keep pagination stable; exposure tracking prevents immediate repeats.
- The ML worker runs separately from request handlers; image/model inference does not block the API response after enqueue.
- Client uses lazy routes, infinite queries, a scroll observer, and skeleton loading.

## 10. Development, tests, and deployment

### Local workflow

Root `AGENTS.md` documents repo-specific commands. Root `.env.development.example` and service-specific examples provide configuration templates. `scripts/dev.sh` is the suggested local Compose entry point. Development Compose runs pgvector/Postgres, Redis, Nest API with hot reload, Python worker, and Vite client; health checks gate dependent services.

The Nest API expects a PostgreSQL URL, Redis host/port, JWT secrets, mail/OAuth/Cloudinary values as used by each module. The Python worker expects `SQLALCHEMY_DB_URL` and Redis configuration; model files are cached under a mounted volume. Vite env comes from `client/src/config/.env.*` and includes API/socket URLs and optional Sentry configuration.

### Tests and CI

- Server unit tests are Jest specs next to services (e.g. `posts.service.spec.ts`, `feed.service.spec.ts`, `auth` service currently has no matching spec visible in the file list). Tests mock Prisma/Redis and assert service behavior.
- `server/test/app.e2e-spec.ts` and `test/jest-e2e.json` exist, but the GitHub tests workflow runs `npm test` (unit tests), not `npm run test:e2e`.
- Feed tests assert recommendation quota, session de-duplication, stable ordering, and surfacing updated posts. Post tests assert transaction attachment validation, queue payload, fan-out behavior, mapping, and ownership errors.
- `.github/workflows/tests.yml` validates Prisma schema, generates client, builds server, runs unit tests with coverage, builds the client, compiles Python files, and checks development/production Compose configuration.
- `.github/workflows/lint-and-format.yml` runs root Biome lint/format plus shell syntax checks.
- Client build is TypeScript (`tsc -b`) followed by Vite build.

No tests or builds were run for this documentation task; the above is the committed workflow definition, not a claim that a current run passed.

### Production workflow

`.github/workflows/docker-build-and-push.yml` builds/publishes four images (server, migration, client, ML worker) for `linux/amd64` and `linux/arm64` on push to `main` or manual dispatch. It tags branch, short SHA, `latest`, and timestamp variants. The release uses immutable SHA tags in the deployment guide.

`docker-compose.prod.yml` runs Caddy, Postgres/pgvector, Redis, one-shot migration, backend, ML worker, and Nginx client. Caddy terminates TLS and routes the public app. Backend waits for successful migration and healthy Redis; worker waits for backend/Postgres/Redis. WebRTC media port range is published separately. `scripts/prod.sh` handles deployment commands; `docs/deployment.md` describes VM setup, secrets, firewall, HTTPS, verification, backups, and rollback.

Operationally important: set a real `MEDIASOUP_ANNOUNCED_IP`, publish matching TCP/UDP media ports in Compose/firewall, keep secrets out of Git, back up PostgreSQL, and test a restore. Production is a single-host Compose setup in the docs; high availability is a possible future move to managed data services and separated application hosts, not the current deployment topology.

## 11. Engineering decisions and trade-offs

| Decision visible in repo | Benefit | Cost / alternative to discuss |
| --- | --- | --- |
| NestJS modules and services | Clear dependency boundaries, testable services, standard guards/pipes. | More framework structure than a small Express service; alternative: simpler framework for a smaller scope. |
| PostgreSQL + Prisma | Relational constraints and typed queries for core entities. | Vector support requires `Unsupported` fields and raw SQL; alternative could be dedicated vector store, but introduces cross-system consistency. |
| Redis sorted sets for friend feed | Fast ordered retrieval and cheap fan-out reads. | Write amplification proportional to friend count; hybrid pull/fan-out and celebrity thresholding can reduce high-degree author cost. |
| Mixed ranking with explicit source quotas | Keeps friend/recommendation/community discovery represented in a page. | Hand-tuned weights need evaluation; quotas can underperform when candidate quality is poor. Use offline evaluation and controlled experiments. |
| Redis Streams + Python worker | Isolates heavier ML dependencies and inference from API runtime. | More services, event schemas, retry/idempotency/observability needs; an outbox helps bridge DB and stream. |
| 384-dim sentence-transformer vectors in pgvector | Lower operational complexity than a separate vector database; supports semantic similarity within Postgres. | Model quality/latency and index tuning need measurement; image moderation uses a separate vision classifier. |
| JWT access token + refresh cookie | Stateless access checks and server-controlled refresh rotation. | LocalStorage token exposure risk and complexity around refresh concurrency; cookie-only/BFF architectures are alternatives. |
| Socket.IO + mediasoup | Realtime messages plus SFU media forwarding. | Stateful connections, room authorization, TURN/network/firewall, and server bandwidth are operational costs. |
| Cloudinary for uploaded media | Offloads storage/transforms/delivery. | Vendor dependency, access/deletion lifecycle, and upload validation need care; object storage/CDN is an alternative. |
| Docker Compose production | Simple deployment and service discovery on a VM. | Single-host failure domain and scaling limits; orchestration/managed data services improve availability at additional cost. |

## 12. Interview introductions

### One-minute version

“Pingpong is a social app I built with a teammate that combines a personalized social feed with community chat. The client is React and TypeScript; the API is NestJS with PostgreSQL and Prisma, while Redis handles feed caches, OTP state, and background events. One of the more interesting flows is post creation: the API claims uploaded attachments and stores a pending post, then a Python worker moderates it, adds category tags, and generates a vector. The feed mixes posts from accepted friends, vector or category recommendations, and trending posts from graph-based communities. We also have direct messages, server channels, notifications, and mediasoup-based voice signaling. I’d describe the recommender as a heuristic and ML-assisted pipeline rather than a production-trained ranking model, and the main engineering areas I’d improve next are durable queue processing and tighter authorization around realtime media operations.”

### Three-minute version

“Pingpong is a two-person social platform project focused on combining familiar social posting with community chat. A user can sign up and verify an email OTP, complete topic onboarding, make posts with media, interact with posts, discover a mixed feed, manage friendships, and join servers with text and voice channels. There’s also one-to-one messaging and notifications.

The system is split into a React 19/TypeScript client, a NestJS API, and a separate Python worker. PostgreSQL stores users and social/chat entities; Prisma handles most relational access. We use pgvector in Postgres for 384-dimensional embeddings. Redis serves several roles: OTP expiry/cooldowns, sorted-set friend feeds, stable feed sessions, and Redis Streams for ML events. Media files are uploaded to Cloudinary. Socket.IO handles events and mediasoup provides the SFU layer for voice/video signaling.

For example, creating a post first uploads files and creates temporary attachment rows. The API transaction creates a pending post and claims those attachment IDs. It then publishes a Redis Stream event containing the post text and image URLs. The worker runs text/image moderation, rejects content if it crosses configured thresholds, or publishes the post with an embedding and category links. The feed service then gets friend candidates from Redis, personalized candidates through pgvector or onboarding categories, and recent community candidates from Louvain cluster membership. A heuristic score considers source, age/activity, likes/comments, media, and confidence; page quotas reserve space across sources, and Redis session state avoids repeats.

The trade-off is that this gives us clear service boundaries and keeps ML work off the API request path, but it introduces a distributed workflow between Postgres and Redis that needs robust retries and reconciliation. The current ranking is transparent but hand-tuned. Also, I’d prioritize a security review of every signaling operation and move persisted access tokens out of localStorage if the threat model calls for it. This project taught me to reason about the full path—not just UI behavior—including database constraints, background work, realtime authorization, and deployment configuration.”

Adapt “I built” to describe your personal contribution accurately. The repository says the project has two members but does not encode individual ownership by feature.

## 13. End-to-end walkthrough

Use this as a whiteboard narrative:

```mermaid
sequenceDiagram
    participant U as User / React
    participant A as Nest API
    participant DB as PostgreSQL
    participant R as Redis Stream
    participant W as Python worker
    participant F as Feed service

    U->>A: POST /api/posts (content, attachmentIds)
    A->>DB: transaction: create PENDING post, claim TEMP attachments
    DB-->>A: commit post and attachments
    A->>R: XADD PROCESS_NEW_POST
    A-->>U: success response
    W->>R: consume event
    W->>W: text/image moderation, embedding, category inference
    W->>DB: set REJECTED or PUBLISHED + vector/categories
    U->>A: GET /api/posts?page=1&sessionId=...
    A->>F: generateMixedFeed()
    par candidate retrieval
        F->>R: friend sorted set / session exposure state
        F->>DB: vector/category candidates
        F->>DB: recent community candidates
    end
    F-->>A: deduplicated and diversified page
    A-->>U: page of PostResponseDto
```

Explain the key consistency boundary: the initial post and attachment association are transactional; the Redis enqueue is after that transaction. Therefore, the database transaction protects the relational claim, but does not guarantee that a corresponding ML event was durably enqueued. That is a good place to discuss an outbox.

For realtime chat, explain a second path: socket handshake JWT → channel/DM room authorization → HTTP message create/edit/delete and DB persistence → gateway emits event to room. Voice differs: signaling negotiates WebRTC transports and mediasoup producer/consumer state; RTP media flows through the SFU rather than through the Nest controller or Postgres.

## 14. Interview questions and model answers

Answers are starting points. Keep them honest to the specific code and your own contribution.

### Project and architecture

**Q: What does the system do?**  
**A:** It combines a personalized social feed, friendship/profile interactions, server-based chat, direct messages, notifications, media uploads, and voice-channel signaling. The implementation is split into a React client, NestJS API, and Python ML worker.

**Q: Why split the ML worker from the API?**  
**A:** Moderation, embedding generation, and graph clustering have heavier Python/model dependencies and variable runtime. The API writes a job to Redis Streams so a separate process can consume it without holding up the user request. That improves request latency and allows independent worker deployment. The trade-off is that I need reliable event handling, retries, idempotency, and monitoring.

**Follow-up:** How would you prevent a DB commit with no corresponding ML job?  
**A:** Use a transactional outbox table written in the same DB transaction as the post and attachment claim. A dispatcher publishes outbox rows to Redis Streams and marks them delivered. The worker should be idempotent, and the dispatcher can retry safely.

**Q: What happens when the cache is empty?**  
**A:** The first feed page detects an empty Redis sorted set and calls `buildFeedOnTheFly`, which queries posts from accepted friends plus the user and repopulates the sorted set. Recommendation sources still come from Postgres.

### Backend and API

**Q: How are requests validated?**  
**A:** Nest’s global `ValidationPipe` transforms DTOs, whitelists declared fields, and rejects non-whitelisted fields. DTO decorators from `class-validator` enforce field types and constraints. Guards separately enforce authentication and permissions.

**Q: What does a guard do versus a service authorization check?**  
**A:** A guard can reject an unauthenticated request or enforce server-level permissions before a controller runs. A service often has entity-specific context, such as checking that a message belongs to a channel or that its sender owns it. Both layers matter; a route guard does not automatically prove ownership of every object ID in the body.

**Q: How does refresh token rotation work?**  
**A:** Login signs access and refresh JWTs, stores a bcrypt hash of the refresh token, and places the token in an HttpOnly cookie. Refresh verifies the JWT, compares the supplied token against the stored hash, signs a new pair, and overwrites the hash/cookie. Logout removes the saved hash and clears the cookie.

**Q: Why bcrypt-hash OTPs in Redis?**  
**A:** Redis gives the OTP a short TTL and fast lookup; hashing avoids storing the clear code in Redis. Attempt counters and resend cooldowns limit guessing and mail abuse. The costs are bcrypt work and the need to protect Redis itself.

### Feed, ML, and databases

**Q: Walk through feed ranking.**  
**A:** `generateMixedFeed` fetches friend, vector/category, and community candidates concurrently. It deduplicates candidates by ID, scores source, recency/activity, engagement, media, confidence, and deterministic session jitter, then fills source quotas before filling the rest of the 20-post page. Session and exposure sets in Redis reduce duplicate impressions.

**Q: Is the ranking model trained?**  
**A:** No trained ranking model is visible in this path. Text embeddings and classifiers use pretrained models, while final ordering is a hand-tuned scoring heuristic. Interaction events update the user embedding, not the ranking weights.

**Q: How is personalization initialized and updated?**  
**A:** Onboarding topics are combined into a descriptive text, encoded into the user’s 384-D vector, and stored in pgvector. Later `LIKE`, `COMMENT`, or `DWELL` events map to weights. The worker moves the user vector toward the post vector using a learning rate and temporal decay, then normalizes it.

**Q: Why use pgvector instead of a separate vector database?**  
**A:** The project already depends on PostgreSQL and the vector workload is directly related to post/user records. Keeping vectors alongside the entities simplifies the data path and deployment. The trade-off is that retrieval/index tuning shares resources with OLTP and Prisma needs raw SQL for vector distance. I’d validate query plans and index choices under realistic data before claiming it scales to a target volume.

**Q: What is the difference between an index and a unique constraint here?**  
**A:** An index supports lookup/order operations; a unique constraint also enforces data correctness. For example, channel/time index supports message history retrieval, while `(userId, serverId)` uniqueness prevents duplicate membership rows.

**Q: Why is `Like` nullable on both `postId` and `commentId`?**  
**A:** One table represents either target type, with `targetType` providing the discriminator. The schema comment acknowledges Prisma does not express the XOR invariant; the service must ensure exactly one target is set. A DB check constraint via migration would strengthen that invariant.

**Q: What are the consequences of fan-out-on-write?**  
**A:** It makes reading a friend feed cheap because new IDs are pushed to followers’ sorted sets. Write cost is proportional to the author’s accepted-friend count, so high-degree accounts can create hotspots. A hybrid strategy can pull posts for very high-degree users and fan out for ordinary ones.

### Frontend

**Q: How do you separate client state from server state?**  
**A:** TanStack Query owns fetched API data and caching; Zustand owns small client-wide state such as auth/session, socket references, current channel, and voice participants. Form/dialog state stays local to components.

**Q: How is feed pagination implemented?**  
**A:** The client uses `useInfiniteQuery` with page numbers and a session ID. An `IntersectionObserver` on a sentinel triggers `fetchNextPage`; a refresh rotates the session ID and scrolls to the top. The API also stores page results/exposure IDs in Redis so that the session has stable ordering and fewer repeats.

**Q: How are concurrent 401s handled?**  
**A:** The Axios response interceptor has an `isRefreshing` flag and a subscriber queue. One request refreshes; others wait for the new token and replay their original requests. On failure the queue rejects, local auth is cleared, and the user is redirected to login.

**Q: What would you change about auth state?**  
**A:** The current access token is persisted in localStorage. I’d first define the threat model and XSS controls; then consider keeping access tokens in memory and bootstrapping through the refresh cookie. That reduces JavaScript-readable credential lifetime but changes page-reload and multi-tab behavior.

### Realtime and system design

**Q: Why Socket.IO for chat, and why mediasoup for voice?**  
**A:** Socket.IO provides room-based event delivery and connection handling for typing, notifications, and message updates. It is not ideal for carrying media. mediasoup is an SFU that forwards WebRTC streams, reducing each browser’s upload burden compared with a full mesh. The cost is stateful SFU resources and network/firewall operations.

**Q: How would you scale Socket.IO across multiple API instances?**  
**A:** The current in-memory Socket.IO room and mediasoup maps are process-local. For chat events across API replicas, use a compatible Socket.IO adapter (commonly Redis) and sticky/upgrade-aware proxying as needed. For media, run dedicated SFU workers and a room-to-SFU routing/control plane; Redis pub/sub alone does not distribute mediasoup RTP state.

**Q: What consistency do you expect for chat messages?**  
**A:** The DB is the source of truth. The service persists messages and broadcasts an event to connected clients; clients can reload history through the cursor endpoint. I would move broadcasts after commit and consider an outbox if we need durable event delivery. The event is a notification of persisted state, not the database itself.

**Q: What is the main authorization concern you would review?**  
**A:** I’d audit authorization on every Socket.IO event and mediasoup operation. The `join-sfu` path verifies membership/channel type, but `produce` should also be tied to an authorized joined room and a socket-owned transport. Typing handlers also accept a client-provided room ID. I’d add negative authorization tests before exposing the feature broadly.

### Security and operations

**Q: What protections exist against password guessing and user enumeration?**  
**A:** Auth endpoints are throttled, OTP verification/reset has attempt limits, resend/reset replies use generic messages, and OTPs expire. Registration still returns a generic failure for an existing email. I’d also monitor rate-limit behavior behind the production proxy and make sure IP extraction is configured safely.

**Q: What is the deployment topology?**  
**A:** Production docs describe Docker Compose on a single Ubuntu VM. Caddy terminates TLS, Nginx serves the static client and proxies API/socket traffic, and Postgres, Redis, API, migration job, and ML worker run as containers. Images publish for amd64 and arm64; mediasoup makes architecture and port configuration operationally important.

**Q: What would you measure first in production?**  
**A:** API p50/p95/p99 and error rates; Redis latency and stream lag/pending entries; DB connection count, slow queries and vector query plans; worker duration/failure/retries; feed source composition and duplicate rate; upload failures; Socket.IO reconnects; and SFU active transports, packet loss, and bandwidth. Then make Sentry alerts useful without capturing unnecessary private content.

### Fundamentals and likely follow-ups

**Q: What is a database transaction, and where does this project use one?**  
**A:** A transaction groups relational operations so they commit or roll back together. Post creation uses it to create a post and atomically claim temporary attachments. Message creation similarly creates a message and associates attachments. Redis enqueue and socket emission are outside the database’s atomic boundary.

**Q: What is idempotency, and where is it needed?**  
**A:** Repeating an operation should not create an unintended second effect. Worker events may be delivered again after a crash, so status/vector/category updates should be safe to repeat. Unique constraints help with categories and user-target likes, but queue-consumer idempotency still needs explicit event handling.

**Q: What is the difference between a queue and a cache?**  
**A:** A cache stores values that can usually be recomputed; a queue stores work that must eventually be handled. Redis is used for both here. They have different durability/eviction needs, so combining them deserves explicit memory and persistence policy.

**Q: What is cosine distance?**  
**A:** It measures angular difference between vectors; lower distance means more similar direction. The code uses pgvector’s `<=>` distance operator and maps `1 - distance` into a clamped confidence score. This conversion is only as meaningful as the embeddings and vector normalization/model behavior.

**Q: How would you test the feed without relying on subjective judgment?**  
**A:** Unit-test ranking invariants and fallback behavior, then use offline metrics such as recall/precision against labeled relevance, diversity/source balance, freshness, and repeat exposure. In a controlled live experiment, measure meaningful engagement and retention with guardrails for diversity and negative feedback. The repo’s current unit tests cover invariants, not a full recommender evaluation program.

## 15. Improvements and how to defend them

Prioritize improvements by impact and ability to verify:

1. **Harden websocket and SFU authorization.** Store the authorized server/channel on socket state after join; require it for producer/consumer/typing operations; ensure transports and producers are owned by that socket; add tests for non-member, wrong-channel, and cross-room attempts. This is a security boundary, so it comes before throughput tuning.
2. **Make post processing durable.** Add an outbox in the same transaction as post creation and attachment claim, publish with retries, consume with idempotency keys, reclaim pending Redis Stream entries, and expose dead-letter/stuck-job metrics.
3. **Reduce token exposure.** Evaluate in-memory access tokens with refresh-cookie bootstrap; add strict CSP and XSS defenses; keep rotation/concurrent refresh behavior tested.
4. **Harden uploads.** Validate size/type/signature on all upload routes, enforce user ownership/quotas, and test file cleanup after abandoned TEMP uploads.
5. **Measure feed quality and cost.** Capture source mix, diversity, freshness, duplicate rate, latency, and user feedback. Add `EXPLAIN ANALYZE` checks on representative data; introduce vector indexes only after confirming the chosen pgvector operator/index configuration.
6. **Separate scaling domains.** If traffic requires it, separate background worker/Redis queue capacity from cache workloads, use managed PostgreSQL/Redis, add Socket.IO adapter support, and move SFU rooms to dedicated media servers. Tie each step to observed bottlenecks.
7. **Improve lifecycle and delivery.** Add integration/e2e tests for auth, upload, worker, and realtime workflows; health/readiness checks for Redis/DB/model availability; backups with restore tests; and migration compatibility checks for rollback.
8. **Review data privacy and retention.** Document how long posts, messages, logs, feedback, and telemetry are retained; redact sensitive Sentry payloads and audit account deletion across Cloudinary and background jobs.

How to defend a suggestion: state the concrete failure or metric it addresses, name the smallest change, define a test/metric for success, then name the added operational complexity. Avoid claiming a system “needs Kafka/Kubernetes” absent measured scale or availability requirements.

## 16. Rapid review sheet

- **API root:** `/api`; Swagger at `/api/docs`.
- **Main stack:** React/TypeScript → NestJS/TypeScript → PostgreSQL/Prisma + pgvector; Redis; Python ML worker; Socket.IO + mediasoup; Cloudinary.
- **Post lifecycle:** `PENDING` → worker moderation → `PUBLISHED` or `REJECTED`.
- **Feed sources:** friends, vector/category similarity, Louvain community trends.
- **Feed output:** 20 posts/page; quotas 8 recommendations, 8 friends, 4 community, then fill; Redis session/exposure tracking.
- **Embedding size/model:** 384 dimensions; `all-MiniLM-L6-v2` referenced in worker/backfill.
- **Interaction weights:** like `1.0`, comment `1.5`, dwell `0.3`; learning rate `0.05` plus temporal decay in worker.
- **Auth:** bcrypt, JWT access bearer, refresh JWT in HttpOnly cookie and bcrypt hash at rest; OTP in Redis with TTL and attempt limit.
- **Tests:** service-level Jest tests and an e2e spec; current CI runs unit tests, not the e2e script.
- **Deployment:** Docker Compose single-host plan; Caddy TLS, Nginx frontend/API/socket proxy, separate Postgres/Redis/API/worker/migration containers.
- **Best honest trade-offs to mention:** event durability gap between Postgres and Redis; localStorage access token; heuristic ranking; process-local realtime/media state; authorization audit for every gateway operation.

### Source files to keep open during interview prep

- `server/src/posts/posts.service.ts`
- `server/src/feed/feed.service.ts`
- `ml-worker/worker.py`
- `ml-worker/cluster_users.py`
- `server/prisma/schema.prisma`
- `server/src/auth/auth.service.ts`
- `server/src/auth/auth.controller.ts`
- `server/src/message/message.service.ts`
- `server/src/message/message.gateway.ts`
- `server/src/signaling/signaling.gateway.ts`
- `client/src/services/homepage/post.ts`
- `client/src/lib/api-client.ts`
- `docker-compose.prod.yml`
- `.github/workflows/tests.yml`
