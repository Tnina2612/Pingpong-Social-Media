# Performance and Engineering Report

Last measured: 2026-12-03. This report covers what the code does today, what was measured, what
was changed as a result, and which achievements are backed by evidence. Every number below was
measured on the benchmark described in [How it was measured](#how-it-was-measured); nothing is
estimated unless it says so.

## Summary

The main bottleneck was in the database layer, not the ranking logic. Prisma's relation `_count`
compiles to a `GROUP BY` over the **entire** `Like` and `Comment` tables whenever more than one
post is loaded, and the feed did that three times per request. Loading counts only for the posts
being returned, adding four missing indexes, and ranking community posts in SQL changed the
benchmark as follows (median of 3 runs, 10 concurrent clients, 100,000 posts):

| Endpoint | Before | After | Change |
| --- | --- | --- | --- |
| `GET /posts` (feed) | 1.1 req/s, p50 8.5 s | 8.0 req/s, p50 1.19 s | 7.3× throughput, −86% p50 |
| `GET /posts` (cached session page) | 5.8 req/s, p50 1.6 s | 167.9 req/s, p50 57 ms | 29× throughput, −96% p50 |
| `GET /users/me` | 21.4 req/s, p50 483 ms | 296.3 req/s, p50 32 ms | 14× throughput, −93% p50 |

Other changes in the same round: the landing page downloads 23% less JavaScript, direct-message
history is paginated, the ML worker retries failed jobs, and the feed now reports whether the
viewer liked each post (it always said "not liked").

## Contents

1. [Architecture and performance overview](#1-architecture-and-performance-overview)
2. [How it was measured](#how-it-was-measured)
3. [Baseline metrics](#3-baseline-metrics)
4. [Existing optimizations](#4-existing-optimizations)
5. [Bottlenecks and root causes](#5-bottlenecks-and-root-causes)
6. [Changes made](#6-changes-made)
7. [Results](#7-results)
8. [Recommendations not implemented](#8-recommendations-not-implemented)
9. [Benchmarking and validation plan](#9-benchmarking-and-validation-plan)
10. [CV-ready achievements](#10-cv-ready-achievements)
11. [Other findings](#11-other-findings)

## 1. Architecture and performance overview

| Layer | Implementation | Performance-relevant parts |
| --- | --- | --- |
| Web client | React 19, Vite 7, React Query, Zustand | 19 lazy routes (67 chunks); feed uses `useInfiniteQuery` with session IDs |
| API | NestJS 11, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL 16 + pgvector | Feed in `server/src/feed/feed.service.ts`; global throttler (60 req/min per IP) |
| Cache and queues | Redis 7 | Feed sorted sets, feed sessions, Redis Streams job queue |
| Realtime | Socket.IO, mediasoup (one worker, one router) | Direct messages, notifications, voice/video |
| ML worker | Python, sentence-transformers, transformers | Toxicity check, 384-dimension embeddings, zero-shot categories, Louvain clustering |

The feed (`FeedService.generateMixedFeed`) merges three candidate sources fetched in parallel:
friends' posts from a Redis sorted set (fan-out on write, rebuilt from PostgreSQL on a miss),
pgvector cosine-similarity recommendations (category matching as a fallback), and trending posts
in the user's Louvain community. Candidates are scored, diversified with per-source quotas, and
filtered against the session's history; each served page is cached per session.

## How it was measured

- **Hardware:** a laptop with an Intel Core i7-10610U (4 cores / 8 threads) running Docker. The
  benchmark API and PostgreSQL each ran in their own container limited to 2 CPUs and 2 GB, roughly
  one m7i-flex.large (2 vCPU, 8 GB) production server.
- **Data:** a synthetic dataset matching the Prisma schema ([`scripts/bench/seed.sql`](../scripts/bench/seed.sql)):
  5,000 users, 100,000 posts (94,984 published with 384-dimension vectors clustered around 17
  topics), 44,919 accepted friendships, 499,736 likes, 200,000 comments, 10,000 attachments; 553 MB.
- **Load:** a closed-loop generator ([`scripts/bench/load.mjs`](../scripts/bench/load.mjs)) with 10
  concurrent clients, 30 seconds per run, 3 runs per scenario, reporting the median run. Each
  request uses a different `X-Forwarded-For` address (the API trusts the proxy header, as in
  production) so the per-IP throttler does not cap the measurement. Redis is flushed before
  each run.
- **SQL:** every statement for single requests was logged with `log_min_duration_statement = 0`;
  individual queries were timed with `EXPLAIN (ANALYZE, TIMING OFF)`, median of 7 runs.
- **Client:** production build sizes (gzip level 9 and brotli computed from `dist/`); first-load
  JavaScript recorded with Playwright on the built site.
- **ML worker:** stage timings inside the ML worker container on 40 real seed posts, PyTorch
  limited to 2 threads ([`scripts/bench/ml-profile.py`](../scripts/bench/ml-profile.py)).

Re-run the API benchmark with `npm run bench` while the development stack is running. It creates
and removes its own database and never touches the development data. `--dist <dir>` benchmarks
another compiled server, and `--skip-migrate --keep` holds the schema still for before/after
comparisons of a migration.

Caveats: a laptop is noisier than a dedicated server, the data is synthetic (likes and comments
are spread uniformly), and the API ran with `NODE_ENV=development`. Use the numbers as relative
evidence and re-run on the production instance before quoting absolute values.

## 3. Baseline metrics

Measured on the code before this round of changes.

| Metric | Value |
| --- | --- |
| `GET /health` (framework overhead) | 1,433 req/s, p50 6.2 ms |
| `GET /users/me` | 21.4 req/s, p50 483 ms, p95 591 ms |
| `GET /posts` feed, 10 concurrent clients | 1.1 req/s, p50 8.5 s, p95 10.5 s |
| `GET /posts` cached session page | 5.8 req/s, p50 1.6 s, p95 2.3 s |
| One feed request, no load | 725 ms; 18 SQL statements; 1,522 ms of database time (run in parallel) |
| One cached session page, no load | 326 ms; 5 SQL statements; 235 ms of database time |
| API memory under load | 179–188 MB |
| ML worker, per post (median) | 817 ms: toxicity 74 ms, embedding 15 ms, zero-shot categories 727 ms |
| ML worker peak memory | 1.55 GB with all three models loaded |
| Web bundle | 67 JS chunks: 1,072 KB raw, 320 KB gzip, 278 KB brotli; CSS 138 KB / 21 KB gzip |
| Landing page first load | 226 KB gzip (15 files) |
| Production images | server 919 MB, client 94.5 MB, ML worker 2.07 GB |
| Server tests | 18 suites, 153 tests, 30.1% statement coverage |

## 4. Existing optimizations

Authorship is from `git log`. "You" means commits by Tnina2612 / Tran Thien Phuc.

| Optimization | Where | Author | Measured effect |
| --- | --- | --- | --- |
| Hybrid push/pull feed: Redis sorted sets, pipelined fan-out on write, 500-entry cap, 7-day TTL, rebuild on a miss | `FeedService.pushPostToFriends`, `buildFeedOnTheFly`, `getRedisFeed` | You (`20ce853`) | A cache hit saves 2 queries (about 67 ms of database time). Before this round the other sources dominated, so cold and warm feeds took the same 725 ms |
| Parallel candidate generation | `generateMixedFeed` (`Promise.all`) | You | 1,522 ms of database work finished in 725 ms of wall time |
| Session page cache: each served page stored as IDs, re-hydrated on repeat | `getCachedSessionPage`, `trackFeedPage` | You (`14e9409`) | 768 → 326 ms per repeat request (−58%), 16 → 5 SQL statements, throughput 1.2 → 5.6 req/s in the same run |
| Asynchronous ML pipeline on Redis Streams consumer groups (replaced RQ) | `ml-worker/worker.py`, `PostsService.enqueueMlJob` | You (`8400923`) | Keeps 817 ms median (p95 above 6 s) of inference per post out of the request |
| Online interest vectors with learning rate and 30-day exponential decay | `update_user_vector` | You | Feature; not a performance optimization |
| Lazy model loading | `worker.py` `get_*` functions | You | Small: all three models load on the first post (1.55 GB) |
| Clustering skipped when the friendship graph is unchanged | `cluster_users.py` | You (`7c9bc97`) | Only skips exact repeats (see section 5) |
| Infinite scroll with `keepPreviousData` and a 30 s stale time | `client/src/services/homepage/post.ts` | You (`af8f60f`) | Not measured |
| zstd/gzip compression at the edge | `deploy/Caddyfile` | You (`d55e349`) | JavaScript 1,072 → 320 KB on the wire (−70%) |
| Route-level code splitting | `client/src/routes/route.ts` | Teammate | Landing page loaded 226 of 341 KB |
| Cursor pagination for channel messages | `MessageService.findByChannel` | Teammate | Not measured |

## 5. Bottlenecks and root causes

Ranked by measured impact.

1. **Relation counts aggregated whole tables.** For a multi-row query Prisma compiles
   `include: { _count: { select: { likes: true } } }` to
   `LEFT JOIN (SELECT "postId", COUNT(*) FROM "Like" GROUP BY "postId")`, with no filter, so its
   cost grows with all likes on the platform rather than the 20 posts on the page. The feed did
   this three times per request (about 90% of its database time); profile post lists and comment
   lists did it too.
2. **Missing indexes.** PostgreSQL does not index foreign keys automatically. `Post(authorId)`,
   `Comment(postId)`, `Comment(parentId)` and `Friendship(receiverId)` had none, so friends' posts,
   per-user counts, comment counts and the friendships `OR` query scanned whole tables.
3. **Community trending ordered by a relation count**, which hit the same whole-table aggregation
   (134 ms per request after the first fix).
4. **Exact vector search** reads every vector: 42–62 ms at 95,000 posts, growing linearly.
5. **Zero-shot categorization** is 89% of the ML worker's time per post. Its 0.5 threshold is
   applied to scores that sum to 1 across all 17 labels, so only 5 of 40 posts received any
   category and none received two, although the code intends multi-category tagging.
6. **Smaller issues:** direct-message history had no limit; the public landing page downloaded
   the Socket.IO and mediasoup clients; failed ML jobs were never retried; mediasoup runs one
   worker (one CPU core) for all calls; the throttler is in memory and Socket.IO has no Redis
   adapter, so the API cannot run as more than one instance.

## 6. Changes made

### 6.1 Engagement counts only for the posts being returned

- **Problem:** whole-table aggregation (bottleneck 1) in `FeedService.hydratePosts`, the
  category recommendations, `UsersService.getMyPosts` / `getUserPosts`, and
  `CommentsService.findByPost` / `findReplies`.
- **Change:** [`server/src/posts/post-engagement.ts`](../server/src/posts/post-engagement.ts)
  adds `withPostEngagement`, which runs `groupBy` queries filtered to the returned post IDs and
  attaches the same `_count` shape, so mapping and scoring code is unchanged. Comments use the
  same approach for like and reply counts. Comment authors are now loaded with only the three
  fields the response uses instead of the full user row.
- **Why it helps:** the filtered queries read only the rows for those posts through the Like
  `(postId, userId)` unique index and the new Comment indexes.
- **Validated by:** unit tests asserting the queries are scoped to the requested IDs; the
  prototype returned identical post IDs, order, counts and sources; the feed counts match the
  single-post endpoint in the browser test.
- **Trade-off:** two or three small queries instead of one large one.

### 6.2 Indexes

- **Change:** migration `20261203155451_add_feed_and_profile_indexes` adds
  `Post(authorId, createdAt)`, `Comment(postId, createdAt)`, `Comment(parentId)` and
  `Friendship(receiverId)`, declared in `schema.prisma`.
- **Why it helps:** turns the scans in bottleneck 2 into index lookups. For a single user,
  PostgreSQL can push the user ID into the existing `_count` subquery, so `GET /users/me` needed
  only the index, no code change.
- **Cost:** under 0.4 s to build each and about 13 MB in total at 100,000 posts; slightly more
  work per insert.

### 6.3 Community trending ranked in SQL

- **Change:** `FeedService.getCommunityTrending` ranks the community's posts from the last 48
  hours by like count with a `LATERAL` count per candidate, then hydrates only the page.
- **Why it helps:** counts likes for a few hundred candidates instead of every post.

### 6.4 Feed like state

- **Problem:** feed hydration never loaded the viewer's like, so every post came back with
  `isLiked: false` and posts the user had liked showed as unliked after a reload.
- **Change:** `withPostEngagement` also returns the viewer's like state; the feed, profile lists
  and session-cached pages use it.

### 6.5 Direct-message history pagination

- **Problem:** `DirectMessagesService.getMessages` returned an entire conversation in one
  response, so payload and latency grew without bound.
- **Change:** the endpoint returns the newest 50 messages (`limit` up to 100) and older pages with
  `cursor`, the same parameter channel messages use. The client keeps one oldest-first list,
  prepends older pages with **Load earlier messages**, keeps the reader's place while doing so,
  and keeps loaded history across refetches.
- **Validated by:** unit tests; a browser test with a 72-message conversation (first page 50,
  prepend to 72, reading position unchanged at y = 218).

### 6.6 Realtime client loaded only when connecting

- **Problem:** `useSocketStore` imported Socket.IO and the mediasoup signaling module at the top
  level, and the login and logout services import the store, so every page downloaded them.
- **Change:** both are imported on the first `connect()`. A counter discards a connection that
  finishes loading after a logout, and an idle-socket check avoids restarting a socket that is
  mid-handshake.
- **Validated by:** the landing page opens no socket; after login the socket connects in about
  0.5 s, as before, without extra connections (three traced runs); sending and receiving direct
  messages works.

### 6.7 ML worker retries

- **Problem:** a job that failed was never acknowledged and never retried; it stayed pending
  forever.
- **Change:** `reclaim_stale_messages` in `ml-worker/worker.py` runs every 30 seconds, claims jobs
  idle for 60 seconds with `XAUTOCLAIM` (failed attempts, or a worker that died mid-job), retries
  them, and moves jobs that fail five times to the `ml-stream:dead` stream. All three settings
  can be overridden by environment variables.
- **Validated by:** a test against Redis with a malformed job: retried once, then dead-lettered
  with its original ID; a valid job was acknowledged on first delivery.

## 7. Results

### Load test (median of 3 runs, 10 concurrent clients)

| Scenario | Throughput before → after | p50 before → after | p95 before → after |
| --- | --- | --- | --- |
| `GET /posts` feed | 1.1 → 8.0 req/s (7.3×) | 8,485 → 1,185 ms (−86%) | 10,488 → 1,811 ms (−83%) |
| `GET /posts` cached session page | 5.8 → 167.9 req/s (29×) | 1,609 → 57 ms (−96%) | 2,297 → 82 ms (−96%) |
| `GET /users/me` | 21.4 → 296.3 req/s (14×) | 483 → 32 ms (−93%) | 591 → 46 ms (−92%) |

All runs returned HTTP 200 only. "Before" is the server compiled from commit `2ba26b3` on the
original schema; "after" is the current code with migration `20261203155451` applied, on the
same database.

### Single requests (no load)

| Request | Before | After |
| --- | --- | --- |
| Feed, empty friend-feed cache | 725 ms; 18 statements; 1,522 ms database time | 202 ms; 28 statements; 142 ms database time |
| Feed, friend-feed cache warm | 726 ms; 16 statements; 1,481 ms | 163 ms; 26 statements; 88 ms |
| Session page, first request | 768 ms; 16 statements; 1,659 ms | 133 ms; 26 statements; 71 ms |
| Session page, repeat | 326 ms; 5 statements; 235 ms | 84 ms; 8 statements; 3.0 ms |
| `GET /users/me` | 5 statements; 69 ms database time | 5 statements; 0.3 ms database time |

The feed now runs more statements, each small, and spends 91% less time in the database.
Exact vector search is now its slowest query (47–109 ms), which is what the HNSW index in
section 8 would address.

### Queries (median of 7 `EXPLAIN ANALYZE` runs)

| Query | Before | After |
| --- | --- | --- |
| Like and comment counts for 20 posts | 200.7 ms | 0.55 ms |
| `GET /users/me` counts | 56.7 ms | 0.20 ms |
| Friends' 100 most recent posts | 53.2 ms | 0.70 ms |
| Friendships of one user | 7.5 ms | 0.10 ms |
| Community trending, 48-hour window | 117.6 ms | 7.35 ms |

### Web client

| Metric | Before | After |
| --- | --- | --- |
| Landing page first-load JavaScript | 226.0 KB gzip (861 KB raw) | 174.5 KB gzip (603 KB raw), −23% |
| Landing page, then the login page | 235.2 KB gzip | 183.7 KB gzip, −22% |
| All JavaScript (69 chunks) | 1,072 KB raw / 320 KB gzip | 1,075 KB raw / 321 KB gzip (code moved, not removed) |
| Store chunk that pulled in the realtime clients | 259 KB raw | 1 KB raw (Socket.IO 43 KB and mediasoup 223 KB now load after login) |

### Direct messages (one conversation with 5,000 messages)

| Metric | Before: whole history | After: newest page |
| --- | --- | --- |
| Response size | 1,864 KB | 18.7 KB (−99%) |
| Response time, median of 7 requests | 81.3 ms | 4.9 ms (−94%) |
| Query time | 2.55 ms | 0.17 ms |

All 5,000 messages remain reachable through 100 cursor pages, each returned exactly once.

## 8. Recommendations not implemented

- **HNSW vector index.** Measured on the benchmark: 42 → 2.9 ms per query, with almost the same
  quality (mean cosine distance of results 0.2218 against 0.2200 for the exact top 50). It was
  not added because Prisma cannot declare HNSW indexes, and `prisma migrate diff` showed the
  next schema migration would contain `DROP INDEX "Post_contentVector_hnsw_idx"`, silently
  removing a hand-added index. Two settings are also required: with the default
  `hnsw.ef_search` of 40, the query returned 40 rows instead of 50 and page 3 came back empty.
  When posts reach several hundred thousand, add it in a hand-written migration, set
  `SET LOCAL hnsw.ef_search = 100` and `SET LOCAL hnsw.iterative_scan = strict_order` in the
  query's transaction, and check every later migration for a `DROP INDEX` on it.
- **Cheaper post categorization.** Similarity between the post embedding and category-name
  embeddings costs 0.02 ms instead of 727 ms (estimated worker throughput 1.2 → about 11 posts/s,
  from the measured stage times), but its top category agreed with the zero-shot model on only
  16 of 40 posts and there is no labeled data to say which is right. Label about 200 posts
  first and compare both. If zero-shot stays, `multi_label=True` makes the 0.5 threshold work as
  intended.
- **Batching embeddings across jobs.** Measured 0.9× (slower) on 2 CPU threads; not worth it.
- **Channel and server counts.** Channel lists count messages and server lists count members
  with the same whole-table pattern. The client does not use those values and the benchmark has
  no message data, so the API was left unchanged; remove the counts or switch them to scoped
  queries before message volume grows.
- **Running more than one API instance.** Needs a Socket.IO Redis adapter, Redis-backed throttler
  storage, and a mediasoup worker per CPU core. The deployment is a single server, and voice or
  video capacity cannot be load-tested here, so these were not added.

## 9. Benchmarking and validation plan

1. Run `npm run bench` before and after a change; `--dist` runs another compiled server and
   `--skip-migrate --keep` holds the schema still while comparing a migration.
2. Use `EXPLAIN (ANALYZE, BUFFERS)` on queries from the PostgreSQL log
   (`log_min_duration_statement`) to see whether time moved.
3. In production, watch Sentry transaction p95 for `GET /posts` and `GET /users/me` (Sentry is
   already integrated), the `ml-stream` backlog with `XPENDING ml-stream ml-workers`, and
   anything in `ml-stream:dead`.
4. Re-run the ML profile after model changes: copy `scripts/bench/ml-profile.py` into the ML
   worker container and run it with `HF_HUB_OFFLINE=1`.
5. For the web client, compare first-load JavaScript with Playwright or Lighthouse on the
   production build.

## 10. CV-ready achievements

### Verified: implemented and measured

- Optimized the news-feed data layer by replacing Prisma relation counts (a whole-table `GROUP BY`
  over 500,000 likes and 200,000 comments on every request) with queries scoped to the returned
  posts, adding four foreign-key indexes, and ranking community posts in SQL. Feed throughput
  rose 7.3× (1.1 → 8.0 req/s) and p50 latency fell 86% (8.5 s → 1.2 s) under 10 concurrent
  users on a 100,000-post benchmark.
- Cut cached feed-page latency 96% (p50 1.6 s → 57 ms) and raised its throughput 29×
  (5.8 → 168 req/s), reducing database time per cached page from 235 ms to 3 ms.
- Raised profile endpoint throughput 14× (21 → 296 req/s) and cut its p50 latency 93%
  (483 → 32 ms) with targeted foreign-key indexes and no code change.
- Paginated direct-message history with cursor-based loading, shrinking the response for a
  5,000-message conversation by 99% (1.86 MB → 19 KB) and its latency by 94% (81 → 5 ms).
- Reduced landing-page JavaScript by 23% (226 → 175 KB gzip) by loading the Socket.IO and
  mediasoup clients only on first connection.
- Built a reproducible load-test harness (synthetic 100,000-post dataset, isolated containers,
  before/after runs with a single command) and used it to verify each optimization.
- Designed a hybrid push/pull news feed in NestJS (Redis sorted-set fan-out with pipelining,
  size caps and TTLs, falling back to pull on a cache miss) that merges friend,
  pgvector-similarity and Louvain-community candidates fetched in parallel.
- Implemented Redis-backed feed sessions that cache each served page, cutting repeat-page latency
  58% (768 → 326 ms) and SQL statements per request from 16 to 5, and raising throughput 4.7×
  (1.2 → 5.6 req/s).
- Migrated ML jobs from RQ to Redis Streams consumer groups running toxicity moderation,
  384-dimension embeddings and zero-shot categorization asynchronously, keeping about 0.8 s
  median (p95 above 6 s) of inference per post out of API requests.
- Enabled zstd/gzip edge compression, cutting JavaScript transfer by 70% (1,072 → 320 KB).

### Implemented, benefit not quantified

- Added retry and dead-letter handling to the Redis Streams ML worker with `XAUTOCLAIM`, so a
  crashed worker or failed job is retried instead of stalling silently.

### Potential, still needs implementation and validation

- HNSW vector index (section 8): about 93% faster similarity search at 100,000 posts.
- Embedding-similarity categorization (section 8): about 9× ML worker throughput, pending a
  labeled quality check.

### Notes on claiming these

- The changes in section 6 and the benchmark harness (the first six verified bullets) were made
  in December 2026 with an AI coding assistant. Claim them
  only to the extent you can explain and defend them in an interview.
- Do not claim the README's "10,000+ seeded posts" (the CSVs contain 2,133), test coverage
  (30%), the A/B testing framework (never called), or lazy routes and channel pagination
  (written by a teammate).

## 11. Other findings

- `FeedConfigService` (A/B strategy selection) is registered but never called; every user gets
  the mixed feed.
- The embedding and toxicity models are English-only, but the seed data includes Vietnamese
  posts. `paraphrase-multilingual-MiniLM-L12-v2` also produces 384-dimension vectors, so it would
  not need a schema change.
- `cluster_users.py` recomputes communities whenever any friendship changes (the 5% threshold
  never decides) and reads the full edge list three times per run.
- `PostsService.findAll` has no route.
