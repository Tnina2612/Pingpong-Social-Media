# Production readiness audit

Audit date: 2026-12-02. This document records what the repository already provides for a
production launch on a custom domain, what was fixed during the audit, and what still needs a
decision or credentials from the operator. The deployment procedure itself is in
[deployment.md](deployment.md).

Legend: ✅ in place · 🛠️ fixed in this audit · ⚠️ operator action or decision needed · ❌ known gap

## Launch blockers

These must be resolved before the site is opened to the public:

1. **Legal placeholders.** The Privacy Policy (12 placeholders) and Terms of Service (11) still
   contain bracketed values such as `[LEGAL ENTITY NAME]`, `[EFFECTIVE DATE]`, `[PRIVACY EMAIL]`,
   `[MINIMUM AGE]`, `[GOVERNING JURISDICTION]`, and `[CONFIRM BACKUP RETENTION]`. They describe the
   operating entity and legal commitments, so they need the owner (and ideally legal counsel).
   Search for `[` in `client/src/app/public/privacy-policy.tsx` and `terms-of-service.tsx`.
2. **Google OAuth credentials.** `server/.env.production` still contains placeholder
   `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` values. `scripts/prod.sh` refuses to deploy and the
   API now refuses to start until real values are set. Register
   `https://<APP_DOMAIN>/api/auth/google/callback` as an authorized redirect URI.
3. **Scheduled, off-host database backups** (see Database below).
4. **DNS, firewall, and `MEDIASOUP_ANNOUNCED_IP`** for the real host (see deployment.md).

## Production builds, environment variables, and secrets

- ✅ Multi-stage Dockerfiles produce non-root production images; CI publishes immutable
  `sha-*` tags for amd64 and arm64.
- ✅ `scripts/prod.sh` enforces mode 600 on env files, rejects template values, requires an
  immutable image tag, and validates Compose before deploying.
- 🛠️ The API validates its production configuration at startup
  (`server/src/config/environment.validation.ts`): required values must be present and not
  placeholders, JWT secrets must be at least 32 characters and different, and `CLIENT_URL` must
  use HTTPS.
- 🛠️ Removed the hard-coded `your-secret-key-change-in-production` JWT fallback from four modules.
- ⚠️ Secrets live in `.env.production` files on the VM. For rotation and audit trails, consider
  AWS SSM Parameter Store / Secrets Manager or OCI Vault, rendered into those files at deploy time.
- ⚠️ Set the GitHub repository variable `VITE_PUBLIC_SITE_URL` (for example
  `https://pingpong.example.org`) so builds include canonical, social-sharing, and sitemap URLs.

## Database

- ✅ Migrations run in a one-shot `migrate` container that must succeed before the API starts.
- ✅ PostgreSQL and Redis are reachable only on the private Compose network.
- 🛠️ `scripts/backup-db.sh` creates verified `pg_dump` archives with retention, and
  `scripts/restore-db.sh` restores them with a confirmation prompt
  (`npm run db:backup` / `npm run db:restore`).
- 🛠️ Redis runs with append-only persistence so queued ML events and OTP state survive restarts.
- ⚠️ Schedule backups and copy them off the host, then test a restore. Example cron entry:
  `15 3 * * * cd /srv/pingpong && ./scripts/backup-db.sh && rclone copy backups remote:pingpong-backups`
- ⚠️ Enable provider disk encryption (EBS / OCI block volume encryption) for data at rest.
- ⚠️ PostgreSQL uses image defaults. Tune memory settings or move to a managed service that
  supports the `vector` extension once real load is known.

## Authentication, authorization, and application security

- ✅ bcrypt password hashing, hashed refresh tokens, HTTP-only strict same-site refresh cookie
  scoped to the refresh endpoint, OTP attempt limits, and request throttling.
- 🛠️ **Rate limiting saw every visitor as the proxy.** Behind Caddy and Nginx all requests
  arrived from the Nginx container, so the 60 requests/minute limit was shared by all users. The
  API now honors `TRUST_PROXY` (set to `2` in `docker-compose.prod.yml`).
- 🛠️ **Any signed-in user could delete any uploaded media** by public ID (visible in every media
  URL). `DELETE /api/upload` now only removes unattached temporary uploads; attached media is
  removed through its post, message, or server deletion flow.
- 🛠️ Upload size limits are enforced while streaming (previously files were fully buffered in
  memory before the 10 MB check, and the multi-file endpoint had no limit at all).
- 🛠️ Login no longer reveals whether an email is registered; activation status is reported only
  after the correct password.
- 🛠️ Security headers: Content-Security-Policy, `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` (Nginx) and HSTS (Caddy);
  `X-Powered-By` and `Server` headers removed.
- 🛠️ Interactive API docs (`/api/docs`) are disabled in production unless `ENABLE_API_DOCS=true`.
- ⚠️ The access token is stored in `localStorage`, readable by any script on the origin. The new
  CSP reduces XSS risk; keeping the access token in memory only would remove it.
- ⚠️ Uploads accept any file type. They are served from Cloudinary's domain, not Pingpong's, but
  an allow-list per feature would reduce abuse.
- 🛠️ The docs page no longer embeds the server's compiled `bootstrap` source (a script copied
  from another project). Tag order is now declared in the OpenAPI document instead.
- ⚠️ No two-factor authentication or account lockout beyond throttling.

## API configuration, validation, error handling, and rate limiting

- ✅ Global `ValidationPipe` with whitelisting, Prisma exception filter, and Sentry global filter.
- ✅ Throttling: 60 requests/minute globally and 10/minute on authentication routes.
- 🛠️ `GET /api/health` checks PostgreSQL and Redis (503 when either is down), is excluded from
  rate limiting, and is used by both Compose health checks.
- 🛠️ Added `GET /api/servers/:serverId/members` (members only) so the community member list shows
  real members.
- ⚠️ Throttle counters are in memory per API process. Running more than one API instance requires
  a shared Redis throttler storage.
- ⚠️ Socket.IO events are not rate limited.

## Performance, scalability, and caching

- 🛠️ Nginx serves content-hashed assets with far-future caching and always revalidates
  `index.html`, so releases take effect immediately.
- ✅ Caddy compresses responses (zstd/gzip); routes are code-split.
- 🛠️ Feed, profile and comment queries no longer aggregate whole tables, four foreign-key indexes
  were added, and direct-message history is paginated. On a 100,000-post benchmark the feed
  handles 7.3× the throughput at 86% lower p50 latency. Details, method, and remaining
  recommendations are in [the performance report](performance-report.md); re-run with
  `npm run bench`.
- ❌ The deployment is a single host: Socket.IO has no Redis adapter and mediasoup runs inside the
  API, so the API cannot be scaled horizontally without further work.
- ⚠️ The ML worker runs models on CPU. Watch queue latency for new posts as traffic grows.

## Logging, monitoring, and error tracking

- ✅ Sentry for the browser, API, and ML worker, configured not to collect cookies, headers,
  bodies, or query strings.
- 🛠️ Docker log rotation (10 MB × 5 files per container) — the default driver never rotates.
- ⚠️ Add external uptime monitoring and alerting on `https://<APP_DOMAIN>/api/health`.
- ⚠️ Logs stay on the host; ship them to a log service if longer retention or search is needed.

## Automated testing and CI/CD

- ✅ CI runs Biome, the server build and Jest suite (18 suites, 153 tests), the client build,
  Python compilation, and Compose validation, and publishes images from `main`.
- 🛠️ New unit tests cover the health check, environment validation, temporary-upload deletion,
  the server members endpoint, and profile community counts (owned communities were counted
  twice). CI now syntax-checks every script in `scripts/`.
- ❌ No end-to-end, frontend, or ML worker tests. The highest-value next step is an end-to-end
  smoke test (sign in, post, comment, message) against the Compose stack.
- ⚠️ No dependency or image vulnerability scanning (Dependabot, `npm audit`, Trivy).
- ⚠️ Deployment is manual (`scripts/prod.sh` with a `sha-*` tag). That is a reasonable default;
  an SSH deploy job behind a protected GitHub environment can automate it later.

## Docker and hosting

- ✅ Non-root containers, health checks, restart policies, and private networking.
- 🛠️ `npm run dev` starts the whole stack with one command in dependency order. It also repairs
  files and volumes left root-owned by older images, and the Node containers reinstall
  dependencies when `package-lock.json` changes.
- 🛠️ The client image failed to build on Docker installations without the buildx plugin
  (`FROM --platform=$BUILDPLATFORM` is empty under the classic builder). The development stage no
  longer pins a platform, while CI keeps building the static bundle natively for multi-arch images.
- ⚠️ No CPU or memory limits per container; add them once real usage is measured.
- ⚠️ The mediasoup UDP/TCP range (40000–40100) must be open in the cloud firewall.

## Domain, DNS, SSL/HTTPS, reverse proxy, and CDN

- ✅ Caddy obtains and renews certificates automatically and redirects HTTP to HTTPS.
- 🛠️ HSTS (one year, no `includeSubDomains` until every subdomain is confirmed HTTPS) and an
  optional `www` redirect template in `deploy/Caddyfile`.
- ⚠️ A CDN or proxy in front of Caddy (for example Cloudflare) must pass WebSockets. Media traffic
  bypasses it, so `MEDIASOUP_ANNOUNCED_IP` must stay the origin's address. Each extra proxy hop
  requires raising `TRUST_PROXY` (or listing the proxy's address ranges).

## SEO, metadata, and social sharing

- 🛠️ Real title and description, theme color, Open Graph and Twitter card tags, a 1200×630
  sharing image, favicon, app icons, and a web manifest.
- 🛠️ `robots.txt` (private app routes disallowed) on every build; canonical URL, absolute
  sharing URLs, and `sitemap.xml` when `VITE_PUBLIC_SITE_URL` is set.
- 🛠️ Every route sets a descriptive page title; unknown URLs show a proper 404 page instead of an
  error screen.
- ⚠️ Pages are rendered client-side. Prerendering the landing and legal pages would make them
  indexable by crawlers that do not run JavaScript.

## Legal, privacy, and content claims

- ✅ Privacy Policy, Terms of Service, Support Center, and an essential-only cookie notice.
- 🛠️ Removed unverifiable claims from the landing and sign-up pages ("40k+ active teams",
  "99.98% uptime SLA", "GDPR & SOC-2 aligned", "250K+ daily conversations", "4,820 online", a
  fictitious "v2.4" release banner) and feature claims the product does not implement
  ("4K screen sharing", "360° spatial audio", "zero algorithmic clutter" for an ML-ranked feed).
- 🛠️ The Privacy Policy and cookie notice no longer list i.pravatar.cc, which is no longer used.
- ❌ Placeholders listed under Launch blockers.
- 🛠️ `LICENSE` (MIT) added to match the README; copyright holder is "Pingpong Social Media
  contributors".
- ⚠️ Fonts load from Google Fonts, which shares visitor IP addresses with Google. Self-hosting
  the fonts removes that transfer (some EU regulators consider it to need consent).

## UI/UX audit summary

Every route was reviewed at desktop (1440 px) and mobile (390 px) widths. Fixed:

- **Fabricated content replaced with real data or removed**: feed sidebars (profile stats,
  communities, friends, friend requests now use the API; invented trending topics and suggested
  creators removed), profile badges and live rooms, community welcome posts, member lists, a
  permanent fake "typing" indicator, sample voice-room participants, DM "mutual friends" counts,
  and a hidden mock card triggered by certain message text.
- **Controls that did nothing** removed or implemented: the header search now searches people
  (Ctrl/⌘ K); friend requests can be accepted and declined; profiles can send, accept, and remove
  friend requests; Share copies the profile link; your own posts can be deleted; profile and
  friend "Message" links open the right conversation.
- **Navigation and responsiveness**: mobile bottom tab bar (Communities and Settings were
  unreachable on phones), a conversation list and back button for direct messages on small
  screens, a channel drawer for communities on small screens, a landing page header with Log in
  and Create account, responsive hero typography, and a consistent brand mark on every page.
- **Accessibility**: labels for message composers and icon-only buttons, a single `main`
  landmark per page, tab semantics for profile tabs, decorative previews hidden from assistive
  technology, and meaningful page titles.

Remaining UI work:

- `AISummaryCard`, `QuickPay`, and `OnlineUser` in `client/src/components/chat/` are unused
  stubs; delete them or build the features.
- Online presence is not implemented, so presence dots were removed rather than faked.
- Biome's accessibility rules are disabled in `biome.json`; enabling them would surface the
  remaining issues automatically.
- DESIGN.md calls for a dark theme, which is not implemented.
