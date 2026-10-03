# Pingpong Social Media — Project Status & Codebase Audit

> **Audit Date:** September 7, 2026  
> **Last Updated:** September 30, 2026 (Post-PR #34 merge & Phase A completion)  
> **Repository:** `Tnina2612/Pingpong-Social-Media`  
> **Monorepo Structure:** Client (`client/`), Server (`server/`), Background ML Worker (`server/ml-worker/`)  
> **Current Status:** Alpha (~58% Feature Complete)

---

## 1. Project Overview

### 1.1 Purpose
**Pingpong** is a hybrid social media platform designed to blend two distinct social paradigms into a single unified application:
1. **Facebook-style Social Feed & Interaction:** Chronological and AI-curated news feeds, posts with media attachments, nested/threaded comment discussions, likes, category tagging, friend networks, and community interest clustering.
2. **Discord-style Real-time Guilds & Communication:** User-created servers with text and voice channels, hierarchical roles with bitmask permissions, real-time messaging with Socket.IO, message reactions, and WebRTC audio/voice channels powered by a Mediasoup Selective Forwarding Unit (SFU).

In addition, the platform includes a **Python ML Worker** integrated via Redis Streams to handle background trust & safety moderation (toxicity and NSFW detection), text vectorization (`all-MiniLM-L6-v2`), zero-shot post classification, and Louvain community graph clustering.

### 1.2 Architecture
```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            REACT 19 SPA (Client)                            │
│           Vite 7 • React Router 7 • Tailwind CSS 4 • Zustand 5 • RQ 5       │
└───────────────────────┬─────────────────────────────┬───────────────────────┘
                        │ HTTP / REST                 │ WebSockets & WebRTC
                        ▼                             ▼
┌──────────────────────────────────────┐     ┌────────────────────────────────┐
│         NESTJS 11 API SERVER         │     │     WEBSOCKET / SFU SERVERS    │
│  Controllers, Services, JWT Auth,    │     │  MessageGateway (Socket.IO)    │
│  Prisma ORM, Cloudinary Upload Cron  │     │  SignalingGateway + Mediasoup  │
└──────────────────┬───────────────────┘     └────────────────┬───────────────┘
                   │                                          │
       ┌───────────┴───────────────┐              ┌───────────┘
       ▼                           ▼              ▼
┌──────────────┐         ┌───────────────────────────────┐
│  POSTGRESQL  │         │          REDIS 7              │
│   (pg16 +    │         │  - Feed Caching (ZSET)        │
│   pgvector)  │         │  - Rate Limiting / OTP TTL    │
└──────▲───────┘         │  - Event Stream ("ml-stream") │
       │                 └───────────────┬───────────────┘
       │                                 │
       │ Read / Update Vectors           │ XREADGROUP
       └───────────────────┐             ▼
                   ┌───────┴─────────────────────────────┐
                   │          PYTHON ML WORKER           │
                   │  - unitary/toxic-bert (lazy)        │
                   │  - Falconsai/nsfw_image_detection   │
                   │  - sentence-transformers (384d)     │
                   │  - Louvain Community Detection      │
                   └─────────────────────────────────────┘
```

### 1.3 Tech Stack Breakdown
| Domain | Technologies & Libraries |
| :--- | :--- |
| **Frontend** | React 19.2.0, TypeScript 5.9.3, Vite 7.3.1, TailwindCSS 4.1.18 (`@tailwindcss/vite`), TanStack Query 5.90.17, React Router 7.12.0, Zustand 5.0.10, Framer Motion 12.29.0, Radix UI primitives, Lucide React, Axios, Socket.IO Client 4.8.3, Mediasoup Client 3.18.7 |
| **Backend** | NestJS 11.0.1, TypeScript 5.7.3, Prisma 7.2.0, `@prisma/adapter-pg` 7.3.0, PostgreSQL 16 (with `pgvector`), Redis 7 (`ioredis` 5.9.2), Socket.IO 4.8.3, Mediasoup 3.19.18, Passport JWT, Cloudinary 2.9.0, Nodemailer 7.0.13, `@nestjs/swagger` 11.2.5 |
| **ML Worker** | Python 3.10+, PyTorch 2.11.0, Transformers 5.3.0, Sentence-Transformers 5.3.0 (`all-MiniLM-L6-v2`), NetworkX 3.6.1, `python-louvain` 0.16, SQLAlchemy 2.0.48, Redis-Py 7.3.0, Pillow |
| **Tooling & Infra** | Docker Compose (Postgres pgvector, Redis, API, ML-worker), Biome 2.3.11, Jest 30.0.0 |

---

## 2. Current Progress & Component Status

### 2.1 Feature Completion Matrix

| Component / Subsystem | Status | Exists in Repo | Details / Current Reality |
| :--- | :---: | :---: | :--- |
| **Authentication & Registration** | 🟢 Complete | Yes | Email + password registration, OTP generation & email dispatch via Nodemailer, OTP verification with Redis cooldown & attempts limiter, login returning access JWT & httpOnly refresh cookie with `hasCompletedOnboarding` flag, refresh rotation with bcrypt hashing. |
| **Password Reset** | 🟢 Complete | Yes | Request reset OTP, Redis cooldown & attempt limits, OTP validation, bcrypt password re-hashing, token invalidation. |
| **OAuth (Google / FB / GitHub)** | 🟡 Partial | Yes | Google OAuth is fully implemented (Backend Passport strategy, Frontend callback redirect). Apple/Meta/GitHub are missing. |
| **Posts (Backend CRUD)** | 🟢 Complete | Yes | Post creation, Cloudinary media attachment, post deletion with parallelized $O(N)$ Cloudinary cleanup, `findById`, `findAll`. ML moderation dispatch correctly passes real Cloudinary URLs. |
| **News Feed Ranking Engine** | 🟢 Complete | Yes | Multi-source feed generator (Redis sorted-set push/pull model for friends, `pgvector` cosine similarity for AI recommendations, category matching fallback, Louvain community trending) with scoring & time decay. API contract aligned with frontend (`stats: { likeCount, commentCount }` and user-hydrated `isLiked`). |
| **Comments & Threading** | 🟢 Complete | Yes | Root comments and nested reply trees (`parentId` self-relation), author information, like counts, and reply counts. |
| **Post & Comment Likes** | 🟢 Complete | Yes | Polymorphic toggle endpoint (`POST /api/likes`) with database compound unique constraints (`postId_userId`, `commentId_userId`). |
| **User Onboarding / Interests** | 🟢 Complete | Yes | Merged from PR #34. Dedicated onboarding page (`onboarding-page.tsx`), interest selection modal (`onboarding-modal.tsx`), route guards in `route.ts`, backend endpoint `POST /api/users/onboarding/interests`, and Redis event `INIT_USER_VECTOR` for vector generation. |
| **User Profile Management** | 🟢 Complete | Yes | Endpoints implemented to view current profile (`/users/me`), view public profile with friends count (`/users/:id`), and update bio/avatar/username (`PATCH /users/me`). |
| **Friendship System** | 🟢 Complete | Yes | Endpoints implemented to send, accept, reject, block, unblock, and list friends/requests. This activates the friends-only feed in the news feed engine. |
| **Discord Guilds / Servers** | 🟢 Complete | Yes | Create server, auto-create default `administrator` and `everyone` roles, join server, delete server with icon cleanup, list joined servers. |
| **Channels (Text & Voice)** | 🟢 Complete | Yes | Channel CRUD scoped to servers. `ServerPermissionGuard` strictly enforces `MANAGE_CHANNELS` permission based on role bitmask. Typo in update error message fixed. |
| **Guild Members & Roles** | 🟢 Complete | Yes | Endpoints added for full custom Role CRUD (`/servers/:serverId/roles`), role assignment, muting members (`/mute`), kicking, and banning members (`/ban`). Hierarchy check correctly implemented using `position` field. |
| **Real-time Guild Messaging** | 🟢 Complete | Yes | Socket.IO gateway broadcasts `send-message`, `update-message`, `delete-message`, `update-message-reactions`. Added `typing-start`/`typing-stop` indicators and `pin-message` event with `MANAGE_MESSAGES` guard. Muted members are blocked from sending messages. |
| **Message Reactions** | 🟢 Complete | Yes | API `POST /api/messages/:id/reactions` implemented with Prisma `ReactionGroup` and `ReactionUser` models. Emits WebSocket broadcast `update-message-reactions`. |
| **Direct Messaging (1-on-1 / DM)** | 🟢 Complete | Yes | Implemented using separate `Conversation` and `DirectMessage` Prisma models. Dedicated `DirectMessagesController` handles CRUD. Uses `MessageGateway` with `join-conversation` for real-time WebSocket events. |
| **Voice Channels (SFU Audio)** | 🟢 Complete | Yes | JWT auth added to `SignalingGateway` on `handleConnection`. Membership and VOICE channel type verified on `join-sfu`. `listenIps` now configurable via `MEDIASOUP_LISTEN_IP`/`MEDIASOUP_ANNOUNCED_IP` env vars. Added `toggle-mute` event. Moved into dedicated `SignalingModule`. |
| **Video Calling** | 🟢 Complete | Yes | Mediasoup router config initializes VP8, VP9, and H264 codecs. Implemented in UI using a dedicated `VideoGrid` rendering `MediaStream` objects for each participant, with a `toggleVideo` feature sending video tracks. |
| **Admin Management** | 🟢 Complete | Yes | `AdminService` fully implemented: list all users, global ban (deactivate + revoke tokens), delete any post, platform stats (user/post/server counts), promote/demote users. All guarded by `GlobalRolesGuard` with `@RequireGlobalRoles`. |
| **Notifications** | 🔴 Missing | No | Listed in README, but **0% implemented**. No notification model, gateway, or API. |
| **AI Chatbot Integration** | 🔴 Stubbed | Yes | Hardcoded static UI card (`AISummaryCard.tsx`) in frontend. No chatbot backend or LLM integration. |
| **QuickPay / Payments** | 🔴 Stubbed | Yes | Static UI component (`QuickPay.tsx`) with hardcoded mock amounts (MoMo/VNPay). No payment gateway. |
| **Python ML Worker** | 🟢 Complete | Yes | Consumes Redis stream events `PROCESS_NEW_POST`, `INIT_USER_VECTOR`, `UPDATE_USER_VECTOR`. Features model lazy loading, memory-managed inference, and Louvain community graph clustering in `cluster_users.py`. |

---

## 2.2 Deep Dive on Discrepancies: Code vs Claims

| Stated Feature / Documented Capability | Actual State in Codebase | Technical Details |
| :--- | :--- | :--- |
| **OAuth Login (Google, Facebook, GitHub)** | 0% Implemented | UI displays buttons with SVGs in `login-form.tsx`, but buttons have no handlers. Zero Passport strategies or server routes exist. |
| **AI Chatbot Integration** | 0% Implemented | Component `AISummaryCard.tsx` contains static hardcoded dinner discussion text ("Sakura sushi, $120 total"). No AI service or API exists. |
| **Video Calling** | 🟢 Complete | Mediasoup is instantiated with video codecs (VP8, VP9, H264). `VideoGrid` component handles video `MediaStream` processing on the client. |
| **Groups & Pages** | Substituted by Discord Servers | No dedicated Facebook-style "Groups" or "Pages" exist; the schema and implementation use Discord-like `Server`, `Member`, `Role`, `Channel`. |
| **Notifications** | 0% Implemented | No database tables, no WebSocket events, and no REST routes exist for notifications. |
| **Rate Limiting** | 🟢 Complete | `@nestjs/throttler` installed and configured globally in `AppModule` (60 req/60s per IP). Auth endpoints have stricter per-controller limit (10 req/60s via `@Throttle`). OTP attempts still additionally capped at 5 via Redis in `auth.service.ts`. |

---

## 3. Dependencies Analysis

### 3.1 Status & Resolutions
1. **Accidental Package Removed:**
   - `"install": "^0.13.0"` has been cleaned and removed from `server/package.json`.
2. **Prisma & Database Baseline:**
   - The PostgreSQL `pgvector` baseline migration (`server/prisma/migrations/20260510042906_init_db/migration.sql`) and `migration_lock.toml` are now tracked in Git.
3. **Framer Motion & TypeScript Build Compatibility:**
   - Framer Motion v12 strict tuple types (`[number, number, number, number]`) in `shape-landing-hero.tsx` and unused variable warnings in chat components have been fully resolved. Both `client/` and `server/` build with 0 compiler errors.

### 3.2 Security Audit & Vulnerabilities
Running `npm audit` across both packages reveals existing package exposures to address in Phase D:
- **Server:** 51 vulnerabilities (2 Critical, 28 High, 17 Moderate, 4 Low)
  - `tar` (Critical): Decompression/parse DoS via unlimited input (GHSA-23hp-3jrh-7fpw).
  - `ws` (High): Memory exhaustion DoS affecting Socket.IO and WebRTC signaling (GHSA-96hv-2xvq-fx4p).
  - `socket.io-parser` (High): Zero-attachment memory exhaustion (GHSA-2m8v-j782-fhvr).
- **Client:** 15 vulnerabilities (12 High, 2 Moderate, 1 Low)
  - `vite` (High): Arbitrary file read via Vite Dev Server WebSocket.
  - `react-router` (High): CSRF bypass in RSC mode.

---

## 4. Technical Debt & Codebase Flaws

### 4.1 [RESOLVED] Broken Client Compilation (`npm run build`)
- **Status:** **Resolved.**
- Resolved all Framer Motion easing type mismatches, removed unused types and parameters in `AudioChannel.tsx`, `ChannelItem.tsx`, and `channel.ts`. `npm run build` bundles cleanly in under 4 seconds.

### 4.2 [RESOLVED] Critical Runtime Data Contract Mismatch (Feed Crash)
- **Status:** **Resolved.**
- Hydrated `stats: { likeCount, commentCount }` and user-specific `isLiked: boolean` across all feed generator sub-pipelines (`hydratePosts`, `scoreAndSort`, `generateFriendsOnlyFeed`) and `mapToDto`. Frontend feed rendering now operates without `TypeError` exceptions.

### 4.3 [RESOLVED] Buggy Post ML Moderation Dispatch
- **Status:** **Resolved.**
- `posts.service.ts` now extracts and verifies real Cloudinary image URLs (`att.url`) for all image attachments rather than sending internal database UUIDs to `enqueueMlJob`, preventing Python `urllib` download failures.

### 4.4 [RESOLVED] Inefficient Nested Loop ($O(N^2)$ API Deletions)
- **Status:** **Resolved.**
- Eliminated redundant outer loop in `posts.service.ts` `deletePost()`; Cloudinary asset deletions are executed in a single parallel batch.

### 4.5 [OPEN] Unauthenticated & Hardcoded WebRTC Signaling
- In `server/src/signaling/signaling.gateway.ts`:
  - `SignalingGateway` has **no authentication guard** and no connection interceptor.
  - `client.data.userId` is never set. When `join-sfu` executes:
    ```typescript
    const userId = client.data.userId; // undefined
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    ```
    The query fails or returns null, breaking room tracking.
  - `MediasoupService.createTransport()` binds `listenIps` to `127.0.0.1`. Remote clients or Docker containers cannot exchange media streams without environment-driven IP configuration.

### 4.6 [RESOLVED] Missing Database Migration History in `main`
- **Status:** **Resolved.**
- Merged and initialized baseline migration `server/prisma/migrations/20260510042906_init_db/migration.sql` with PostgreSQL `vector` extension support. Removed `/prisma/migrations` ignore rule from `server/.gitignore`.

### 4.7 [OPEN] Hardcoded Secrets and Insecure Configurations
- `server/.env.example` contains actual test credentials:
  - `JWT_ACCESS_SECRET="kakakakamaythangngu"`
  - `SQLALCHEMY_DB_URL` Prisma Accelerate URL.
  - Default email credentials `sakaka@gmail.com`.
- No rate limiting middleware on login or post routes despite mentions in documentation.

---

## 5. Database Seeding & Synthetic Data Assets

### 5.1 Schema & Relational Analysis
The database schema (`server/prisma/schema.prisma`) contains **15 interrelated models**:
1. `User` (interests vector `vector(384)`, `selectedCategories`, community link)
2. `Community` (Louvain cluster IDs, `themeVector`)
3. `Friendship` (bidirectional social graph, unique pairs)
4. `Category` (pre-defined content taxonomies)
5. `Post` (`contentVector`, status enum, moderation reasons)
6. `_CategoryToPost` (many-to-many relationship)
7. `Comment` (threaded hierarchy via `parentId`)
8. `Like` (polymorphic XOR target: Post or Comment)
9. `Server` (guild containers)
10. `Role` (bitmask permissions)
11. `Member` (user-server bridge)
12. `Channel` (TEXT, VOICE)
13. `Message` (replies via `replyToId`, soft delete)
14. `ReactionGroup` & `ReactionUser` (emojis and user associations)
15. `Attachment` (Cloudinary URLs, status TEMP/USED)

### 5.2 Seeding Assets Merged into `main`
With PR #34 merged, the repository now includes complete, curated seed datasets and an execution script:
1. **Runner Script:** [`server/ml-worker/seed_data.py`](file:///home/nyasu/Projects/Pingpong-Social-Media/server/ml-worker/seed_data.py)
   - Uses SQLAlchemy and SentenceTransformers (`all-MiniLM-L6-v2`) to batch-encode posts and user interest vectors.
   - Executes direct SQL inserts with pgvector syntax for high throughput.
2. **Datasets in [`server/seed-data/`](file:///home/nyasu/Projects/Pingpong-Social-Media/server/seed-data/):**
   - `public-Post-selection.csv` (2,867 posts)
   - `public-Post-selection (1).csv` (2,177 posts)
   - `public-Post-selection (2).csv` (2,051 posts)
   - `public-Post-selection (3).csv` (2,345 posts)
   - `public-Post-selection (4).csv` (690 posts)
   - `public-User-selection.csv` (48 realistic user personas)
   - **Total:** **Over 10,130 categorized posts** ready for local and staging database initialization.

---

## 6. Remaining Work to Reach Production

### Phase A: Core Reliability & Fixes [COMPLETED]
- [x] Fix the 7 TypeScript errors in `client/` to restore `npm run build`.
- [x] Align the Feed API contract: return `stats: { likeCount, commentCount }` and `isLiked` in `feed.service.ts` and `posts.service.ts`.
- [x] Fix the ML worker enqueue call in `posts.service.ts` to pass attachment URLs instead of UUIDs.
- [x] Eliminate the $O(N^2)$ loop in post deletion.
- [x] Establish and commit the baseline database migration in `server/prisma/migrations/`.

### Phase B: Essential Social Features & Seeding [CURRENT]
- [x] Merge `origin/frontend/add-onboarding-topic-selection` into `main` (Merged in PR #34: onboarding page, modal, seed data, worker lazy loading).
- [ ] Execute database seeding runner (`server/ml-worker/seed_data.py`) to hydrate local/test database with the 10,000+ curated posts.
- [x] Build the Friendship module: controller, service, and DTOs (`sendRequest`, `acceptRequest`, `rejectRequest`, `listFriends`, `blockUser`).
- [x] Build User Profile endpoints (`GET /api/users/me`, `PATCH /api/users/me`, `GET /api/users/:id`).
- [x] Implement message reactions API (`POST /api/messages/:id/reactions`).
- [x] Implement Direct Messaging (1-on-1 / DM) with Conversation models, REST API, and WebSocket support.

### Phase C: Media & Communication Hardening
- [ ] Add JWT authentication to `SignalingGateway` connection handshake.
- [ ] Configure Mediasoup `listenIps` with configurable environment variables (public IP / Docker bridge).
- [ ] Add VP8/H264 video codec support to Mediasoup router and frontend video track attachment for video calls.
- [ ] Connect Python worker community clustering (`cluster_users.py`) to an automated schedule or admin trigger.

### Phase D: Operations, Security & Testing
- [ ] Remove hardcoded credentials from `.env.example` and generate secure defaults.
- [ ] Implement Redis-backed rate limiting on all public authentication and write endpoints.
- [ ] Resolve high-severity npm vulnerabilities (`npm audit fix`).
- [ ] Write integration test suites for Auth, Posts, Feeds, and Server Channels.
- [ ] Create `.github/workflows/ci.yml` for automated linting, building, and testing.

---

## 7. Audit Conclusion & Executive Summary

### 7.1 Overall Project Status
**Alpha (~58% Complete).**  
Following the resolution of Phase A blockers and the successful merge of PR #34 (`origin/frontend/add-onboarding-topic-selection`), the project's foundation is significantly strengthened:
- Both client and server compile cleanly with zero TypeScript errors.
- The user onboarding flow and interest vector generation are end-to-end operational.
- The ML worker now supports lazy model loading and Louvain graph clustering.
- Over 10,000 curated posts and seed users are integrated into the repo.
- The Feed API contract is stabilized and hydrated.

### 7.2 Estimated Completion Percentage
- **Architecture & Infrastructure:** 80%
- **Backend APIs:** 60%
- **ML & Recommendation Service:** 75%
- **Frontend Implementation:** 50%
- **Testing & Production Readiness:** 20%
- **Overall Completion:** **~58%**

### 7.3 Biggest Remaining Blockers & Risks
1. **Missing Friendship API:** While the `Friendship` model exists in the database schema, no controllers or endpoints exist to create or accept friend requests. This directly blocks friend-based feed delivery and dynamic social graph generation.
2. **Insecure WebRTC Signaling:** `SignalingGateway` accepts unauthenticated socket connections, leaving `client.data.userId` undefined and causing SFU voice room joins to fail.
3. **Missing User Profile Endpoints:** Users cannot view or update their profile, bio, or avatar (`/api/users/me`).

---

## 8. Recommended Next Actions

To maintain momentum, execute the following prioritized steps:

1. **Step 1: Build the Friendship Module**
   - Implement `FriendshipController`, `FriendshipService`, and DTOs (`sendRequest`, `acceptRequest`, `rejectRequest`, `listFriends`).
   - This unlocks full functionality for the friends-only feed and Louvain community graph.

2. **Step 2: Implement User Profile Endpoints**
   - Implement `GET /api/users/me` and `PATCH /api/users/me` to support avatar changes and bio updates.

3. **Step 3: Run Database Seeder**
   - Execute `server/ml-worker/seed_data.py` to populate PostgreSQL with the 10,130 post records and test vector recommendations under realistic scale.

4. **Step 4: Secure WebRTC Signaling**
   - Add JWT token validation to `SignalingGateway.handleConnection`.
   - Set `client.data.userId` from the verified token and make Mediasoup `listenIps` configurable.
