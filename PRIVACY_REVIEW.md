# Pingpong Privacy Policy — Repository Evidence Review

Audit date: October 6, 2026  
Status: Pre-publication engineering and legal review

This memo records the repository evidence used to draft the in-product Privacy Policy. It describes what the checked-in application does; it does not establish facts about production hosting, company practices, contracts, backups, or off-repository systems. Those items are listed as confirmation gaps below.

## 1. Service and audience visible from the code

Pingpong is an authenticated social and communications application with profiles, interest onboarding, posts and attachments, comments, likes, friendships, community servers and roles, channel and direct messages, notifications, and live voice/video/screen sharing. The stored relationships are defined in `server/prisma/schema.prisma:17-380`; the client routes expose feed, messaging, direct messaging, profiles, and onboarding in `client/src/routes/route.ts:86-144`; live capture is implemented in `client/src/utils/signaling.ts:64-73` and `client/src/utils/signaling.ts:184-203`.

The code contains no age gate, date-of-birth field, parental-consent flow, target-country selection, or organization/customer tenancy model. The target audience and minimum age therefore cannot be determined from the repository.

## 2. Personal data inventory

### Account, authentication, and recovery data

- Email address, username, password hash, account activation state, role, account timestamps, last-seen time, and a hashed refresh token are stored on the user record (`server/prisma/schema.prisma:17-30`). Passwords are hashed with bcrypt before storage (`server/src/auth/auth.service.ts:65-85`, `server/src/auth/auth.service.ts:251-276`).
- Email registration creates a hashed six-digit verification code in Redis for five minutes and emails the plaintext code to the user (`server/src/auth/auth.service.ts:61-85`). Verification and reset attempt counters also expire after five minutes; resend cooldowns expire after 60 seconds (`server/src/auth/auth.service.ts:164-219`, `server/src/auth/auth.service.ts:222-280`).
- Google sign-in requests the `email` and `profile` scopes and receives the Google account ID, email, display name, and profile photo (`server/src/auth/strategies/google.strategy.ts:7-24`). The provider and provider account ID are stored in the OAuth account table (`server/prisma/schema.prisma:65-75`); the resulting email, username, and avatar are used for the Pingpong account (`server/src/auth/auth.service.ts:283-337`). A one-time OAuth exchange record containing the Google profile is held in Redis for 60 seconds (`server/src/auth/auth.service.ts:340-359`).
- Access-token claims include user ID, email, and role (`server/src/auth/auth.service.ts:31-50`). The browser persists the access token and a limited user object in `localStorage` under `auth-storage`; temporary email/password state is deliberately excluded from persistence (`client/src/hooks/useAuthUser.ts:17-50`). The API client sends the access token as a bearer credential and sends cookies with requests (`client/src/lib/api-client.ts:4-7`, `client/src/lib/api-client.ts:36-45`).
- The refresh token is also stored as a bcrypt hash in PostgreSQL (`server/src/auth/auth.service.ts:53-59`) and delivered to the browser in an HTTP-only, `SameSite=Strict` cookie that is marked `Secure` in production and scoped to the refresh endpoint (`server/src/auth/auth.controller.ts:73-85`; rotation repeats these controls in `server/src/auth/auth.service.ts:121-150`). Logout invalidates the database value and clears the cookie (`server/src/auth/auth.service.ts:153-162`).
- Verification and password-reset emails are sent through Nodemailer’s Gmail service and disclose the recipient email address and one-time code to that service (`server/src/mail/mail.service.ts:9-16`, `server/src/mail/mail.service.ts:19-68`).

### Profile and social data

- Optional avatar URL and biography, username, creation date, selected interest categories, post/community/friend counts, top collaborators, mutual connections, relationship state, and community memberships are processed for profiles (`server/src/users/users.service.ts:44-103`, `server/src/users/users.service.ts:160-295`).
- The authenticated user can change username, biography, and avatar URL (`server/src/users/users.controller.ts:58-64`; client control at `client/src/components/profile/edit-profile-dialog.tsx:12-124`). A user-supplied avatar URL causes viewers’ browsers to request that external host.
- Friendship requests, accepted friendships, and blocks are stored with participant IDs and timestamps (`server/prisma/schema.prisma:89-101`). Community membership records store join time, optional nickname, mute state, roles, and server ID (`server/prisma/schema.prisma:227-242`); bans can include a reason (`server/prisma/schema.prisma:347-359`).
- Recipient search and conversation listings expose other users’ username, avatar, biography, and last-seen time to authenticated users (`server/src/direct-messages/direct-messages.service.ts:13-52`). Public-profile responses expose interests, limited communities, mutual connections, and relationship status to authenticated viewers (`server/src/users/users.service.ts:160-295`). The current user’s email is returned only from the authenticated `users/me` response (`server/src/users/users.service.ts:44-103`).

### Content, communications, and activity

- Posts store author, text, attachments, comments, likes, automated content vector, categories, moderation status, and moderation reason (`server/prisma/schema.prisma:103-126`). Comments may include text and media URLs; likes and message reactions store the acting user and target (`server/prisma/schema.prisma:134-199`).
- Community servers and channels store names, icons, owners, members, roles, permissions, messages, and attachments (`server/prisma/schema.prisma:201-306`). Channel messages store content, replies, reactions, sender membership, timestamps, and a deletion flag (`server/prisma/schema.prisma:261-282`).
- Direct-message conversations store both participant IDs; messages store sender, content, optional file URL, timestamps, and a deletion flag (`server/prisma/schema.prisma:308-339`). Access is limited to conversation participants (`server/src/direct-messages/direct-messages.service.ts:55-70`).
- Notifications store recipient, optional issuer, event type, content, optional post association, read status, and timestamps (`server/prisma/schema.prisma:361-380`).
- Uploaded files are sent to Cloudinary. Pingpong stores the returned URL and public ID along with original filename, MIME type, byte size, type, status, and associations (`server/src/upload/upload.service.ts:15-46`; `server/src/cloudinary/cloudinary.service.ts:9-37`).
- The global and authentication rate limiters apply limits per IP, so request IP addresses are necessarily processed for throttling (`server/src/app.module.ts:38-44`; `server/src/auth/auth.controller.ts:29-32`). Application logs can contain user IDs, usernames, socket IDs, post IDs, vector weights, action counts, and errors (examples: `server/src/signaling/signaling.gateway.ts:35-53`, `server/src/feed/tasks.service.ts:32-60`, `server/src/posts/posts.service.ts:44-65`). No explicit log sink or retention rule is configured in the repository.
- When their runtime-specific DSNs are configured, the React client, NestJS API, and Redis Streams worker send errors, stack traces, operation/request traces, environment/release labels, and ordinary transport metadata to Sentry (`client/src/instrument.ts`; `client/src/main.tsx`; `client/src/routes/route.ts`; `client/src/errors/error-page.tsx`; `server/src/instrument.ts`; `server/src/app.module.ts`; `server/src/signaling/signaling.gateway.ts`; `server/src/message/message.gateway.ts`; `server/src/notifications/notifications.gateway.ts`; `server/ml-worker/sentry_config.py`; `server/ml-worker/worker.py`). Worker telemetry can include Redis operation names and timing; queue payload collection is disabled. All three configurations exclude inferred user identity, cookies, HTTP headers and bodies, URL query values, generative-AI content, database query data, queue payloads, and stack-frame local variables. Session Replay is not enabled. The React client now includes an explicitly user-triggered Sentry feedback form; it sends the user's description, current page URL, ordinary technical request data, and any optional name/email they enter. Screenshot capture and automatic account-detail prefill are disabled (`client/src/instrument.ts`; `client/src/lib/sentry-feedback.ts`; `client/src/app/private/settings.tsx`; `client/src/components/homepage/profile-dropdown.tsx`). Python continuous profiling and Sentry Logs are configurable but disabled by default (`server/.env.example`).

### Live media and presence

- The browser requests microphone, camera, and screen-capture permission and creates WebRTC transports containing ICE and DTLS connection data (`client/src/utils/signaling.ts:14-98`, `client/src/utils/signaling.ts:184-203`).
- The server verifies community membership, associates a user ID/username/avatar with the room, forwards audio/video through a Mediasoup SFU, tracks participants/producers/transports in memory, and computes active-speaker IDs (`server/src/signaling/signaling.gateway.ts:57-143`, `server/src/signaling/signaling.gateway.ts:148-269`; `server/src/mediasoup/mediasoup.service.ts:11-21`). Disconnect cleanup removes this in-memory state (`server/src/signaling/signaling.gateway.ts:301-394`).
- No recording or persistent live-media storage path was found. No application-layer end-to-end encryption implementation was found; the SFU receives and forwards media. The “REC” and “E2E Encrypted” labels in `client/src/components/chat/AudioRoom.tsx:279-290` are therefore unsupported by the audited implementation and must not be repeated as privacy promises.

## 3. Automated processing and profiling

- Onboarding requires at least three interests, stores the selected categories on the user record, and queues vector initialization (`server/src/users/users.service.ts:12-41`). The client tells users these interests are visible on their profile (`client/src/components/homepage/onboarding-modal.tsx:121-128`).
- A backend endpoint accepts authenticated `LIKE`, `COMMENT`, and `DWELL` events, assigns weights, and queues an interest-vector update (`server/src/feed/interactions.controller.ts:15-41`). No call to that endpoint was found in the audited client, so the server capability exists but client-side dwell tracking is not currently evidenced.
- New post text and image URLs are queued in Redis for the Python worker (`server/src/posts/posts.service.ts:44-65`, `server/src/posts/posts.service.ts:90-132`). The worker uses locally loaded Hugging Face ecosystem models to classify toxic text and NSFW images, reject content above thresholds, derive a 384-dimensional content embedding, and categorize posts (`server/ml-worker/worker.py:23-74`, `server/ml-worker/worker.py:80-167`). Image files are fetched from their Cloudinary URLs for analysis (`server/ml-worker/worker.py:99-115`). No hosted Hugging Face inference API call was found.
- The worker converts selected topics into a user interest vector and can adjust it toward post vectors using interaction weights and time decay (`server/ml-worker/worker.py:211-235`, `server/ml-worker/worker.py:237-307`).
- Feed ranking uses friend relationships, selected categories, user/content-vector similarity, an inferred community cluster, recency, engagement counts, and whether the post has media (`server/src/feed/feed.service.ts:181-249`, `server/src/feed/feed.service.ts:252-353`, `server/src/feed/feed.service.ts:356-423`).
- A weekly task runs Louvain community detection over all user IDs and accepted friendship edges, then saves each inferred cluster assignment on user records (`server/src/feed/tasks.service.ts:9-30`; `server/ml-worker/cluster_users.py:101-196`).
- These automated outcomes affect post publication and feed ordering. The repository contains no appeal control, explanation request, personalization opt-out, or ability to reset the interest vector.

## 4. Storage locations and retention evidenced in code

| Location | Data | Code-backed retention behavior |
| --- | --- | --- |
| PostgreSQL via Prisma | Accounts, profiles, social graph, content, messages, notifications, permissions, bans, vectors, categories, inferred clusters | Most records have no automatic expiry. Retention and backup schedules are not in the repository (`server/prisma/schema.prisma:12-380`). |
| Redis | OTPs, retry/cooldown keys, OAuth exchange codes, feed caches, ML streams, clustering state | OTP/attempt keys: five minutes; cooldown/OAuth keys: 60 seconds (`server/src/auth/auth.service.ts:84`, `server/src/auth/auth.service.ts:164-170`, `server/src/auth/auth.service.ts:195-215`, `server/src/auth/auth.service.ts:340-344`). Feed caches: seven days (`server/src/feed/feed.service.ts:7-11`, `server/src/feed/feed.service.ts:131-141`). Clustering graph state has no expiry (`server/ml-worker/cluster_users.py:89-99`). Redis Stream event trimming is not configured. |
| Cloudinary | Uploaded images, audio, video, and files | Unused temporary attachments older than five minutes are deleted by a minute-by-minute cleanup task (`server/src/upload/cleanup.service.ts:14-47`). Post deletion and account deletion attempt to delete identified associated Cloudinary media (`server/src/posts/posts.service.ts:168-204`; `server/src/users/users.service.ts:119-129`). Other media retention is not defined. |
| Sentry, when configured | Browser, API, and Redis-worker errors, stack traces, operation/request timing, Redis operation metadata, release/environment labels, and ordinary transport metadata; user-submitted feedback descriptions, current page URL, and optional name/email; configured data-minimization exclusions are described above | Error diagnosis, performance monitoring, and user-initiated feedback/incident reporting (`client/src/instrument.ts`; `client/src/lib/sentry-feedback.ts`; `client/src/main.tsx`; `client/src/routes/route.ts`; `client/src/errors/error-page.tsx`; `client/src/app/private/settings.tsx`; `client/src/components/homepage/profile-dropdown.tsx`; `server/src/instrument.ts`; `server/src/app.module.ts`; `server/ml-worker/sentry_config.py`; `server/ml-worker/worker.py`). Feedback screenshots are disabled. Retention is controlled outside the repository and must be confirmed. |
| Browser | Access token and limited current-user object in local storage; refresh cookie; in-memory temporary credentials and media streams | Local storage persists until logout, account deletion, application clearing, browser clearing, or replacement. Logout and successful account deletion clear application auth state (`client/src/hooks/useAuthUser.ts:34-50`; `client/src/services/auth/logout.ts:12-21`; `client/src/services/account.ts:22-27`). Live media state is stopped/cleared on leave (`client/src/utils/signaling.ts:213-249`). |

Deletion behavior is uneven:

- The post-deletion API removes the PostgreSQL post and attempts to delete all associated Cloudinary media (`server/src/posts/posts.service.ts:168-204`). The audited client does not expose this API.
- Deleting a direct message retains the message row and metadata but sets `content` to null and marks it deleted (`server/src/direct-messages/direct-messages.service.ts:129-145`). The audited client has no delete mutation; it only listens for a deletion socket event (`client/src/app/private/direct-messages.tsx:101-126`).
- Deleting a channel message marks it deleted but does not clear its content (`server/src/message/message.service.ts:289-322`). The audited client exposes no edit/delete mutation (`client/src/services/chat/message.ts:1-36`).
- Account deletion is available to authenticated users through Settings and requires the exact phrase `DELETE @username` (`server/src/users/users.controller.ts:79-98`; `client/src/app/private/settings.tsx:530-680`). The database transaction deletes the user, their authored channel messages and memberships, cascaded social records, and empty owned communities; populated owned communities transfer to their longest-standing remaining member (`server/src/users/users.service.ts:23-117`). Identified Cloudinary media and related Redis keys are then removed on a best-effort basis (`server/src/users/users.service.ts:119-154`). No self-service data export, OAuth unlink, consent dashboard, privacy-request workflow, or backup-deletion process was found.

## 5. Third parties and direct browser disclosures

| Recipient | Data evidenced in code | Purpose/evidence |
| --- | --- | --- |
| Google OAuth | Google account ID, email, display name, profile photo; OAuth redirect metadata | Optional account sign-in (`server/src/auth/strategies/google.strategy.ts:7-24`). |
| Gmail / Google | Recipient email and verification or password-reset OTP | Transactional account email (`server/src/mail/mail.service.ts:9-68`). |
| Cloudinary | Uploaded file bytes and file metadata; content URLs are later fetched for moderation | Media hosting/delivery (`server/src/cloudinary/cloudinary.service.ts:9-37`; `server/src/upload/upload.service.ts:15-46`). |
| Sentry, when configured | Browser, API, and Redis-worker errors, stack traces, operation/request timing, Redis operation metadata, release/environment labels, and ordinary network metadata; user-submitted feedback description, current page URL, and optional name/email; configured data-minimization exclusions are described above | Error diagnosis, performance monitoring, and user-initiated feedback/incident reporting (`client/src/instrument.ts`; `client/src/lib/sentry-feedback.ts`; `client/src/main.tsx`; `client/src/routes/route.ts`; `client/src/errors/error-page.tsx`; `client/src/app/private/settings.tsx`; `client/src/components/homepage/profile-dropdown.tsx`; `server/src/instrument.ts`; `server/src/app.module.ts`; `server/ml-worker/sentry_config.py`; `server/ml-worker/worker.py`). Feedback screenshots are disabled. |
| Google Fonts | A visitor’s browser directly requests a Google-hosted stylesheet/font resources, ordinarily disclosing request/network metadata to Google | Remote font import (`client/src/index.css:1`). |
| DiceBear API | When a post author lacks an avatar, the visitor’s browser requests a DiceBear URL whose seed includes the author’s username, plus ordinary request/network metadata | Avatar fallback (`client/src/components/homepage/post.tsx:74-77`). |
| i.pravatar.cc | Visitor request/network metadata; the current right sidebar uses fixed sample-avatar URLs | Sample avatars (`client/src/components/homepage/right-sidebar.tsx:44-50`, `client/src/components/homepage/right-sidebar.tsx:131-137`, `client/src/components/homepage/right-sidebar.tsx:173-179`). |
| User-selected avatar hosts | Visitor request/network metadata and the requested URL | Arbitrary avatar URLs are accepted (`client/src/components/profile/edit-profile-dialog.tsx:94-101`). |

PostgreSQL, Redis, and application hosting providers are configured by environment and cannot be identified from code. The repository contains Sentry browser, server, and worker error/performance monitoring plus user-initiated feedback reporting, but no ad, payment, marketing automation, third-party product-analytics, session-replay, or cookie-consent SDK. This is a code finding, not proof that production infrastructure has no other external logging or monitoring.

## 6. Security controls evidenced in code

- Bcrypt hashing for passwords, OTPs, and refresh tokens (`server/src/auth/auth.service.ts:53-85`, `server/src/auth/auth.service.ts:251-276`).
- Short-lived OTPs, attempt limits, resend cooldowns, generic recovery responses to reduce enumeration, global 60-request/minute throttling, and stricter 10-request/minute authentication throttling (`server/src/auth/auth.service.ts:164-280`; `server/src/app.module.ts:38-44`; `server/src/auth/auth.controller.ts:29-32`).
- HTTP-only, strict-same-site refresh cookies marked secure in production; bearer-token authentication and refresh-token rotation (`server/src/auth/auth.controller.ts:73-85`; `server/src/auth/auth.service.ts:121-150`).
- Authenticated API and socket guards, participant/community membership checks, and role/permission guards (examples: `server/src/users/users.controller.ts:8-12`, `server/src/direct-messages/direct-messages.service.ts:55-62`, `server/src/signaling/signaling.gateway.ts:35-79`, `server/src/message/message.controller.ts:27-31`).
- CORS allow-list configuration and request validation that strips/rejects non-whitelisted fields (`server/src/main.ts:29-42`).

Limits and caveats:

- The access token is readable by client-side JavaScript because it is stored in local storage (`client/src/hooks/useAuthUser.ts:42-49`).
- The repository does not establish encryption at rest, backup encryption, a content-security policy, infrastructure TLS configuration, audit logging, security certifications, incident response, vulnerability management, or formal access-control procedures.
- The UI claims “256-bit SSL encryption” and “GDPR & SOC-2 aligned” (`client/src/components/authentication/signup-form.tsx:361-375`) and claims live rooms are recording and end-to-end encrypted (`client/src/components/chat/AudioRoom.tsx:279-290`). Those claims are not substantiated by this repository and should be removed or separately documented before launch.

## 7. User-facing privacy controls actually implemented

Implemented in the web client:

- Edit username, biography, and avatar URL (`client/src/components/profile/edit-profile-dialog.tsx:12-124`).
- Choose onboarding interests before proceeding (`client/src/components/homepage/onboarding-modal.tsx:59-105`), although the UI statement that they can later be changed in settings is unsupported because no settings control was found (`client/src/components/homepage/onboarding-modal.tsx:212-216`).
- Log out, which invalidates the server refresh token, clears the cookie, disconnects sockets, clears query state, and clears browser auth state (`server/src/auth/auth.service.ts:153-162`; `client/src/services/auth/logout.ts:12-21`).
- Permanently delete the account after exact-phrase confirmation. Successful deletion clears the refresh cookie, disconnects sockets, clears client query/auth state, and returns the user to the public landing page (`server/src/users/users.controller.ts:79-98`; `client/src/services/account.ts:10-34`; `client/src/app/private/settings.tsx:598-680`).
- Grant or deny browser microphone, camera, and screen permissions, mute audio, stop video/screen share, and leave a live room (`client/src/utils/signaling.ts:64-73`, `client/src/utils/signaling.ts:151-249`).
- Mark notifications read (`client/src/components/homepage/notifications-dropdown.tsx:29-48`).

Backend capabilities without a corresponding audited web-client control include post deletion, message editing/deletion, DM editing/deletion, blocking/unblocking, channel deletion, and server deletion. They should not be described as available self-service web controls until surfaced and tested.

Not implemented: comprehensive content-by-content deletion, data export/download, privacy-request submission, consent withdrawal, cookie controls, analytics opt-out, personalization/profiling opt-out, interest-vector reset, automated-moderation appeal, Google-account unlink, retention preferences, or parental consent.

## 8. Material facts that code cannot determine

These must be confirmed before publication; the policy uses bracketed placeholders where necessary.

1. **Controller identity:** legal entity name, entity type, registered address, and any representative or data-protection officer.
2. **Contact channels:** privacy email, postal address, support contact, and identity-verification process for rights requests.
3. **Jurisdictions and audience:** principal establishment, launch countries/states, target audience, minimum age, and whether children are knowingly served.
4. **Legal bases:** contract, legitimate interests, consent, legal obligation, and any special-category basis if GDPR/UK GDPR or similar regimes apply.
5. **Production vendors and locations:** application/database/Redis/logging/backup/CDN providers, Sentry organization/region and contractual role, deployment regions, subprocessors, and cross-border transfer safeguards.
6. **Retention schedule:** account/content retention, unactivated accounts, messages and soft-deleted rows, logs, Sentry events/traces, Redis Streams, media, legal holds, backups, and deletion propagation.
7. **Rights workflow:** which privacy rights apply, request intake, verification, authorized agents, response timelines, appeals, and supervisory-authority contacts.
8. **Business disclosures:** legal-demand handling, fraud/safety disclosures, corporate transactions, and whether data is ever sold, shared for cross-context behavioral advertising, or used for marketing outside this repository.
9. **Automated decisions:** human-review/appeal process and whether moderation or profiling has legal or similarly significant effects in any launch market.
10. **Security governance:** production TLS, encryption at rest, access controls, audit logs, incident response, breach notice, certifications, and vendor DPAs.
11. **Consent and communications:** whether any non-essential cookies, analytics, marketing email, push notifications, or consent-management tooling exist outside the audited repository.

## 9. Reviewer notes and launch blockers

- Replace every bracketed placeholder in the policy before publication.
- Remove or substantiate the unsupported encryption/compliance/recording claims identified above.
- Fix the onboarding promise that users can change interests “anytime from settings,” or implement that control.
- Decide whether channel-message deletion should erase content; it currently only flips a flag.
- Confirm that account deletion meets the launch jurisdictions' requirements, especially for backups, logs, legal holds, and third-party cleanup failures; provide export, privacy-request, and automated-moderation appeal workflows where required.
- Review Cloudinary’s configuration: its published privacy notice states uploaded assets may be public by default. Confirm asset access controls and do not invite sensitive uploads without an appropriate design and contract.
- Confirm the Sentry project region, event/trace retention, access controls, data-processing agreement, and production sampling rate before enabling its DSN in production.
- Replace remote sample-avatar and font dependencies, proxy them, or retain their disclosure after validating vendor privacy/contract terms.
- Have qualified privacy counsel review the policy, this evidence memo, vendor agreements, and actual production configuration before publication. This memo and draft are not legal advice.
