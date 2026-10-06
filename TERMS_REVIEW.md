# Pingpong Terms of Service — repository audit and reviewer checklist

Audit date: October 6, 2026

This document records the repository evidence used to prepare the in-product Terms of Service. It is an engineering/product inventory, not legal advice. Line references describe the audited working tree and should be refreshed if the cited files change.

## 1. Evidence-backed product inventory

### Service and users

- Pingpong is an account-based social service. Authenticated users can maintain profiles, choose onboarding interests, and view their own or another user's posts and profile information (`server/src/users/users.controller.ts:15-77`, `server/src/users/users.service.ts:44-103`, `server/src/users/users.service.ts:160-295`).
- Users can publish text posts with media attachments, view a personalized feed, retrieve individual posts, and delete their own posts (`server/src/posts/posts.controller.ts:23-124`, `server/src/posts/posts.service.ts:90-145`, `server/src/posts/posts.service.ts:168-204`).
- The social layer includes comments and replies, likes, friend requests, accepted friendships, removal, and blocking (`server/src/comments/comments.controller.ts:24-110`, `server/src/likes/likes.controller.ts:15-34`, `server/src/friendships/friendships.controller.ts:13-64`). Blocking is represented as a friendship status; the code does not establish that it blocks every other interaction (`server/src/friendships/friendships.service.ts:135-190`).
- Users can create and join community servers with text or voice channels, role permissions, and membership controls (`server/src/server/server.controller.ts:23-112`, `server/src/server/server.service.ts:39-105`, `server/src/server/server.service.ts:215-268`, `server/prisma/schema.prisma:201-259`).
- Community members can exchange channel messages and reactions. Senders can edit or soft-delete their own channel messages (`server/src/message/message.controller.ts:34-133`, `server/src/message/message.service.ts:39-143`, `server/src/message/message.service.ts:228-321`).
- Users can exchange one-to-one direct messages. Participants can read a conversation, and senders can edit or soft-delete their own messages (`server/src/direct-messages/direct-messages.controller.ts:32-107`, `server/src/direct-messages/direct-messages.service.ts:55-145`).
- Authenticated server members can join live voice rooms. The signaling layer supports audio and video producers and consumers; it tracks room membership and active speakers in memory and does not implement recording (`server/src/signaling/signaling.gateway.ts:57-143`, `server/src/signaling/signaling.gateway.ts:183-269`, `server/src/signaling/signaling.gateway.ts:301-394`).
- The repository and status document label the product beta. The terms therefore describe feature availability conservatively (`README.md:1-5`, `PROJECT_STATUS.md:5-19`).

### Accounts and authentication

- Email/password registration creates a user with a bcrypt-hashed password and sends a five-minute email OTP; activation is required for password login (`server/src/auth/auth.service.ts:65-118`, `server/src/auth/auth.service.ts:164-192`). Passwords must have at least eight characters (`server/src/auth/dto/register.dto.ts:23-32`).
- Sessions use JWT access and refresh tokens. Refresh tokens are hashed in the database, and the browser receives the refresh token in an HTTP-only, same-site cookie that is secure in production (`server/src/auth/auth.service.ts:31-59`, `server/src/auth/auth.controller.ts:58-106`). Logout revokes the stored refresh token and clears the cookie (`server/src/auth/auth.controller.ts:109-126`, `server/src/auth/auth.service.ts:153-162`).
- Password-reset OTPs expire and reset attempts are capped. A successful reset revokes the stored refresh token (`server/src/auth/auth.service.ts:222-280`).
- Google OAuth is implemented with `email` and `profile` scopes. New or existing users can be linked to a Google provider account (`server/src/auth/strategies/google.strategy.ts:7-24`, `server/src/auth/auth.service.ts:283-359`).
- No age field, date of birth, parental-consent flow, or organization-account flow exists in the schema or registration DTO (`server/prisma/schema.prisma:17-63`, `server/src/auth/dto/register.dto.ts:4-32`). Eligibility must therefore remain a legal/product decision.

### Paid plans, billing, and purchases

- There is no billing module, payment controller, subscription model, purchase model, or payment SDK in the server package. The only QuickPay artifact is a static client component with hardcoded recipient, amount, and buttons (`client/src/components/chat/QuickPay.tsx:5-41`; `server/package.json`).
- The project status explicitly identifies QuickPay/payments as a stub with no backend or gateway (`PROJECT_STATUS.md:18`, `PROJECT_STATUS.md:45`, `PROJECT_STATUS.md:85-86`).
- The Terms therefore state that no paid plans or payment processing are currently offered and do not include pricing, renewal, cancellation, tax, or refund obligations.

### User-generated content and visibility

- Stored user content includes profile username/avatar/bio; posts and attachments; comments and comment media URLs; server names/icons; channel messages, replies and reactions; and direct messages (`server/prisma/schema.prisma:17-63`, `server/prisma/schema.prisma:103-151`, `server/prisma/schema.prisma:174-225`, `server/prisma/schema.prisma:261-339`).
- Posts can be delivered to accepted friends and can also be recommended to other authenticated users by content similarity, selected categories, and community clusters (`server/src/feed/feed.service.ts:70-178`, `server/src/feed/feed.service.ts:181-249`, `server/src/feed/feed.service.ts:252-353`). Published posts also appear on author profiles (`server/src/users/users.service.ts:297-323`).
- Channel messages require server membership to read or send, and muted members cannot send (`server/src/message/message.service.ts:39-63`, `server/src/message/message.service.ts:146-225`). Direct-message history is limited to the two conversation participants (`server/src/direct-messages/direct-messages.service.ts:55-71`). Voice rooms require authenticated server membership (`server/src/signaling/signaling.gateway.ts:35-84`).
- The repository contains no existing content-ownership or license terms. The draft's limited operational license is a contractual assumption needed to host, transmit, moderate, and recommend content; it should be approved by counsel.

### Automated moderation and recommendation features

- Onboarding requires at least three topics. Topics are stored and sent to the ML worker to initialize a 384-dimensional interest vector (`server/src/users/users.service.ts:12-41`, `server/prisma/schema.prisma:52-58`).
- Post text and image URLs are queued for automated processing when a post is created (`server/src/posts/posts.service.ts:44-65`, `server/src/posts/posts.service.ts:90-132`).
- The ML worker uses `unitary/toxic-bert` for text toxicity, `Falconsai/nsfw_image_detection` for images, `all-MiniLM-L6-v2` for embeddings, and a zero-shot classifier for categories. High-confidence toxic text or NSFW images causes a post to be rejected with a moderation reason (`server/ml-worker/worker.py:23-74`, `server/ml-worker/worker.py:80-167`). Because the worker is a separate process and exceptions are logged, the Terms say posts **may** be automatically analyzed rather than promising universal screening (`server/ml-worker/worker.py:344-375`).
- Likes, comments, and dwell signals carry different weights and are sent to update a user's interest vector (`server/src/feed/interactions.controller.ts:15-41`, `server/src/feed/dto/track-interaction.dto.ts:4-28`, `server/ml-worker/worker.py:237-307`).
- Feed ranking combines friends, vector/category recommendations, graph-based community trends, recency, engagement, media, and confidence (`server/src/feed/feed.service.ts:181-249`, `server/src/feed/feed.service.ts:321-423`, `server/src/feed/feed.service.ts:493-510`). Weekly Louvain clustering groups users from accepted friendship edges (`server/src/feed/tasks.service.ts:9-29`, `server/ml-worker/cluster_users.py:101-196`).
- A generative-AI summary card exists only as hardcoded UI, with no LLM or chatbot backend (`client/src/components/chat/AISummaryCard.tsx:3-31`, `PROJECT_STATUS.md:44`, `PROJECT_STATUS.md:83-84`). The draft does not promise generative output and identifies preview assistant UI as illustrative.

### Third-party services

- Google is a direct user-facing third party for optional OAuth sign-in (`server/src/auth/strategies/google.strategy.ts:7-24`, `server/src/auth/auth.controller.ts:208-274`). Google's own terms may apply to the user's Google account and consent flow.
- Cloudinary stores and delivers uploaded images, video, audio, and raw files (`server/src/cloudinary/cloudinary.service.ts:7-37`, `server/src/upload/upload.service.ts:15-46`). Cloudinary is used as Pingpong's service provider; the repository does not present a separate Cloudinary agreement to Pingpong end users.
- When configured, Sentry receives limited client error/performance telemetry and processes feedback or incident reports that users choose to submit (`client/src/instrument.ts`, `client/src/lib/sentry-feedback.ts`, `client/src/main.tsx`, `client/src/routes/route.ts`, `client/src/errors/error-page.tsx`, `client/src/app/private/settings.tsx`, `client/src/components/homepage/profile-dropdown.tsx`). It is a service provider rather than a separate user-facing sign-up flow.
- Gmail/Nodemailer sends verification and reset emails (`server/src/mail/mail.service.ts:5-68`). PostgreSQL, Redis, Socket.IO, Mediasoup, and Hugging Face-hosted model packages are infrastructure or libraries rather than separate user-facing sign-up flows.
- No repository file incorporates a third party's terms by reference. The draft links to current official Google and Cloudinary terms for transparency without asserting that every Cloudinary customer term binds Pingpong users.

### Enforced limits and access boundaries

- HTTP routes are globally limited to 60 requests per 60 seconds per IP; authentication routes are limited to 10 per 60 seconds (`server/src/app.module.ts:38-44`, `server/src/auth/auth.controller.ts:29-32`).
- OTP verification and password-reset attempts are capped at five per five minutes; resend operations use a 60-second cooldown (`server/src/auth/auth.service.ts:164-180`, `server/src/auth/auth.service.ts:195-216`, `server/src/auth/auth.service.ts:222-260`).
- Single-file upload is capped at 10 MB. The multiple-upload endpoint accepts at most ten files but does not apply the same per-file size validator in its controller (`server/src/upload/upload.controller.ts:34-88`).
- Channel messages have a 4,000-character maximum (`server/src/message/dto/create-message.dto.ts:15-24`). Post and comment content must be non-empty (`server/src/posts/dto/create-post.dto.ts:55-71`, `server/src/comments/dto/create-comment.dto.ts:24-43`).
- Server membership and role permissions gate channel management, messaging, and live voice access (`server/src/server/server.controller.ts:16-112`, `server/src/message/message.controller.ts:27-50`, `server/src/signaling/signaling.gateway.ts:57-84`).

### Suspension, moderation, and deletion

- Platform moderators or super-admins can delete any post; super-admins can globally ban a user by setting `isActivated` false and revoking the refresh token (`server/src/admin/admin.controller.ts:24-41`, `server/src/admin/admin.service.ts:34-78`). The code does not implement a reinstatement or appeal endpoint.
- Authorized community moderators can kick, mute, assign roles, remove roles, and ban members. Banned users cannot rejoin the server (`server/src/member/member.controller.ts:15-103`, `server/src/member/member.service.ts:9-140`, `server/src/server/server.service.ts:231-268`).
- Post authors can delete their own posts, and the service attempts to delete attached media from Cloudinary before deleting the database post (`server/src/posts/posts.service.ts:168-204`).
- Direct-message deletion sets `deleted` true and clears message content. Channel-message deletion sets `deleted` true but retains the stored content field (`server/src/direct-messages/direct-messages.service.ts:129-145`, `server/src/message/message.service.ts:289-321`). Comments have no delete route.
- Server owners can delete a server; schema cascades remove its channels and related data (`server/src/server/server.service.ts:190-212`, `server/prisma/schema.prisma:201-225`).
- Authenticated users can permanently delete their account from Settings after entering the exact confirmation phrase `DELETE @username` (`server/src/users/users.controller.ts:79-98`, `client/src/app/private/settings.tsx:530-680`, `client/src/services/account.ts:10-34`). The service deletes the user and authored content covered by database cascades, explicitly deletes authored channel messages and memberships, transfers populated owned communities to their longest-standing remaining member, and deletes owned communities with no other members (`server/src/users/users.service.ts:23-117`). Identified Cloudinary attachments and related Redis keys are cleaned up after the database transaction on a best-effort basis (`server/src/users/users.service.ts:119-154`).

## 2. Material gaps and draft assumptions

The following cannot be established from the repository and must be confirmed before publication:

1. **Contracting party.** The authentication and onboarding footers say “Pingpong Technologies Inc.,” but no corporate registration information, address, or package author confirms that entity. The draft uses `[LEGAL ENTITY NAME]`, `[ENTITY FORM AND JURISDICTION]`, and `[MAILING ADDRESS]`.
2. **Effective date.** The audit date is not automatically the publication date. The draft uses `[EFFECTIVE DATE]`.
3. **Age and eligibility.** No age gate exists. The draft uses `[MINIMUM AGE]` and requires any legally necessary parental consent.
4. **Geographic scope.** Launch countries, consumer-law exposure, sanctions/export posture, and language precedence are unknown.
5. **Governing law and disputes.** The draft uses `[GOVERNING JURISDICTION]` and `[EXCLUSIVE VENUE]`. It does not impose arbitration or a class-action waiver without an explicit business decision and jurisdiction-specific review.
6. **Warranty and liability policy.** The draft uses a conventional as-is disclaimer but leaves the monetary cap as `[LIABILITY CAP]` for counsel and the business to approve.
7. **Indemnification.** A narrow user-content/misuse indemnity is included as an assumption and should be checked for enforceability in each launch market.
8. **Contacts and notice.** `[LEGAL NOTICE EMAIL]`, `[SUPPORT EMAIL]`, `[PRIVACY OR SUPPORT EMAIL]`, `[NOTICE METHOD]`, and a mailing address are unresolved.
9. **Privacy documentation.** An in-product Privacy Policy page and links now exist, but its bracketed operator, contact, jurisdiction, production-vendor, and retention details remain unresolved and must be completed before publication (`client/src/app/public/privacy-policy.tsx`; `PRIVACY_REVIEW.md`).
10. **Moderation and appeals.** Automated rejection and admin/community enforcement exist, but no formal reporting, notice, appeal, reinstatement, or repeat-infringer process exists. The draft uses `[APPEALS POLICY OR PROCESS]` rather than inventing one.
11. **Account deletion and retention.** Self-service account deletion is implemented, but no documented backup-retention schedule or deletion-propagation commitment exists. Product and legal teams must confirm how backups, logs, unidentified external media, legal holds, and failed third-party cleanup attempts are handled.
12. **Pricing and refunds.** No paid service exists, so paid terms are intentionally omitted. Add them only when checkout, billing, cancellation, tax, and refund behavior are implemented and approved.

## 3. Publication checklist

- Resolve every square-bracket placeholder in the page.
- Resolve and legally review the linked privacy policy; consider separate community guidelines and an IP complaint process.
- Implement the support, legal-notice, data-export/privacy-request, and moderation-appeal channels promised in the final text; keep the implemented self-service account-deletion flow operational.
- Decide whether the product will serve minors and build the corresponding age/consent controls.
- Reconcile product marketing claims with production behavior, especially beta status, uptime/security claims, payments, and AI previews.
- Have qualified counsel review the final Terms for every launch jurisdiction before publication.
