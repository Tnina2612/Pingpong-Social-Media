# Pingpong - Social Media Platform (Beta)

**English** | [Tiếng Việt](README.vi.md)

[![Tests](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/tests.yml/badge.svg)](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/tests.yml)
[![Lint and Format](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/lint-and-format.yml/badge.svg)](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/lint-and-format.yml)
[![Docker Build and Push](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/docker-build-and-push.yml/badge.svg)](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/docker-build-and-push.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?logo=postgresql&logoColor=white)
![Python](https://img.shields.io/badge/Python-ML_worker-3776AB?logo=python&logoColor=white)

Pingpong is a next-generation, hybrid social media platform that fuses the algorithmic timeline mechanics of Facebook/X with the real-time server and voice-channel community mechanics of Discord. 

Built with scalability in mind, it features real-time messaging, WebRTC-based SFU voice and video calling, and an AI-powered "For You" feed driven by a Python ML worker and Postgres vector embeddings.

---

## ✨ Core Features

* **Hybrid Social Graph:** Follow users, send friend requests, or join dedicated community "Servers" (Guilds).
* **🤖 AI-Powered Feed:** NLP-based content recommendation engine utilizing `pgvector` and SentenceTransformers to rank posts by cosine similarity to your interests.
* **💬 Real-Time Messaging:** Instant direct messages (DMs) and server channel text chat with typing indicators and read receipts, powered by Socket.IO.
* **🎙️ Voice & Video Calling:** Highly scalable, real-time audio and video channels powered by Mediasoup (SFU). Includes active speaker detection and media toggling.
* **🛡️ Roles & Permissions:** Robust bitmask-based role hierarchy for server administration (mute, ban, manage channels).
* **🔔 Real-Time Notifications:** Live WebSocket-driven notifications for likes, comments, friend requests, and mentions.
* **🔐 Secure Authentication:** JWT-based auth with Nodemailer OTP verification, plus seamless Google OAuth integration.
* **👑 Admin Dashboard:** Global administration tools for content moderation, user banning, and platform analytics.

---

## 🛠️ Tech Stack

### Frontend (`/client`)
* **Core:** React 19, TypeScript, Vite 7
* **State Management:** Zustand 5 (global), TanStack React Query 5 (server state)
* **Routing:** React Router 7
* **Styling & UI:** Tailwind CSS v4, Radix UI (shadcn/ui), Framer Motion
* **Real-time:** Socket.IO Client, Mediasoup Client

### Backend (`/server`)
* **Core:** NestJS 11, TypeScript, Node.js
* **Database:** PostgreSQL (with `pgvector` extension)
* **ORM:** Prisma
* **Caching & Pub/Sub:** Redis (ioredis)
* **Real-time:** Socket.IO, Mediasoup (C++ WebRTC SFU)
* **File Storage:** Cloudinary

### Machine Learning Worker (`/ml-worker`)
* **Core:** Python 3.10+, SQLAlchemy
* **AI/ML:** `sentence-transformers` (all-MiniLM-L6-v2), `networkx` (Louvain community clustering)
* **Task Queue:** Redis Streams

---

## 🚀 Getting Started

### Prerequisites
* **Docker Engine** with the **Compose v2** plugin (`docker compose`). The **buildx** plugin is recommended for faster cached builds but not required.
* **Node.js 20+** and npm (to run the root scripts and for editor tooling)

### Quick start (one command)

```bash
git clone https://github.com/yourusername/pingpong-social-media.git
cd pingpong-social-media
npm run dev
```

`npm run dev` runs [`scripts/dev.sh`](scripts/dev.sh), which:

1. Creates any missing development env files from the committed `*.example` templates (existing files are never overwritten) and sets `LOCAL_UID`/`LOCAL_GID` on Linux.
2. Validates the Compose configuration and warns about placeholder credentials.
3. Repairs files and volumes left root-owned by older images, then builds and starts every service with Docker Compose.

Services start in dependency order, enforced by health checks:

| Order | Service | Address | Notes |
| ---: | --- | --- | --- |
| 1 | PostgreSQL (pgvector) | `localhost:5432` | Persistent `postgres_data` volume |
| 1 | Redis | `localhost:6379` | Cache, OTP state, ML event stream |
| 2 | API (NestJS) | `http://localhost:3000/api` | Applies migrations, then reports ready at `/api/health`; Swagger at `/api/docs` |
| 3 | Web client (Vite) | `http://localhost:5173` | Hot reload |
| 3 | ML worker (Python) | — | Consumes Redis Streams; downloads models on first start |

Fill in the JWT, Google OAuth, mail, Cloudinary, and Sentry values in the generated `server/.env.development`, `client/src/config/.env.development`, and `ml-worker/.env.development` files. Source folders are bind-mounted, so code changes reload automatically. When `package-lock.json` changes (for example after a pull), the Node containers reinstall dependencies on their next start.

If WebRTC clients connect from another device, set `MEDIASOUP_ANNOUNCED_IP` in the root `.env.development` file to the Docker host's reachable IP.

### Everyday commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Build and start the whole stack in the foreground (Ctrl+C stops it) |
| `npm run dev:detach` | Same, in the background |
| `npm run dev:logs` / `npm run dev:ps` | Follow logs / show service status |
| `npm run dev:stop` / `npm run dev:down` | Stop the containers / remove them (volumes are kept) |
| `npm run db:migrate` | Create and apply a Prisma migration inside the API container |
| `npm run db:backup -- --dev` | Write a verified database dump to `backups/` |
| `npm run install:all` | Install root, server, and client dependencies on the host (editor tooling, local builds) |
| `npm run check` | Lint, format check, server and client builds, and server tests |
| `npm run prod:check` / `npm run prod` | Validate / start the production stack (see below) |

### Docker production setup

The production stack pulls immutable application images published by GitHub Actions, serves the Vite bundle through Caddy and unprivileged Nginx, runs database migrations as a one-shot image, and does not expose PostgreSQL or Redis ports to the host. Caddy obtains and renews the public TLS certificate automatically and adds HSTS; Nginx adds the Content-Security-Policy and other security headers.

```bash
npm run prod:check   # create/validate the three .env.production files without starting anything
npm run prod         # pull the release images and start the stack
```

The production script enforces mode `600` on its env files, never overwrites their contents, rejects placeholder credentials and example addresses, requires an immutable `sha-*` image tag, validates Compose, pulls the release images, and starts the production stack in detached mode. The API itself also refuses to start in production with missing, placeholder, or weak secrets.

Set `APP_DOMAIN` to a public DNS name whose A record points to the host's reserved public IP. Only Caddy publishes ports 80 and 443; Nginx proxies `/api` and Socket.IO to the private backend service. Public `VITE_*` values are embedded by the image workflow from GitHub repository variables and are visible in the browser; never place secrets in them.

See [the cloud VM deployment guide](docs/deployment.md) for AWS EC2 and Oracle Cloud setup, DNS, firewall rules, releases, verification, backups, and rollback, and [the production readiness audit](docs/production-readiness.md) for the launch checklist and known gaps.

### Running services without Docker (optional)

Start PostgreSQL (with `pgvector`) and Redis yourself, then:

```bash
# API
cd server
npm install
cp .env.development.example .env.development   # point DATABASE_URL/REDIS_* at your services
npx prisma migrate deploy
npx prisma generate
npm run start:dev:docker                        # NestJS in watch mode

# Web client (new terminal)
cd client
npm install
cp src/config/.env.development.example src/config/.env.development
npm run dev

# ML worker (new terminal)
cd ml-worker
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python worker.py
```

---

## 🌱 Database Seeding (Synthetic Data)

To test the platform with a bustling, realistic dataset, Pingpong comes with a two-step data hydration pipeline:

1. **Seed Crawled Data (Base Dataset):**
   Hydrates the database with 10,000+ real-world categorized posts.
   ```bash
   cd ml-worker
   source .venv/bin/activate
   # Ensure SQLALCHEMY_DB_URL is set in ml-worker/.env.development
   python seed_data.py
   ```

2. **Seed Synthetic Social Graph:**
   Generates users, friendships, nested comments, likes, and DMs on top of the base dataset.
   ```bash
   cd server
   npx tsx prisma/seed-synthetic.ts
   ```

3. **Seed Topic Posts (Feed Recommendations):**
   Adds 40 persona accounts and about 50 original posts per feed category, with categories, embeddings, likes, comments, and friendships, so topic recommendations work right after onboarding. Safe to re-run; `--reset` removes only what it added.
   ```bash
   docker exec pingpong_ml_worker python seed_topic_posts.py
   # or from ml-worker with the virtualenv active, e.g. with more posts:
   python seed_topic_posts.py --per-category 80
   ```

4. **Seed Image Posts (Openverse, Bluesky, Mastodon, Reddit, DEV):**
   Crawls image posts for every feed category into `ml-worker/seed-data/image-posts.json`, with each original author's name, handle, profile and avatar URL, then seeds them as posts by the step 3 personas that credit and link the original. Seeding runs the worker's moderation models first. Reddit needs `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET`. Safe to re-run; `seed --reset` removes only what it added.
   ```bash
   docker exec pingpong_ml_worker python seed_image_posts.py crawl --platforms bluesky,mastodon,devto --per-category 30
   docker exec pingpong_ml_worker python seed_image_posts.py seed
   ```

---

## 📁 Repository Structure

```text
pingpong-social-media/
├── client/                 # React 19 Frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── hooks/          # Custom React & Zustand hooks
│   │   ├── pages/          # Route-level components
│   │   ├── services/       # Axios API clients
│   │   └── utils/          # Mediasoup & WebRTC utilities
├── server/                 # NestJS Backend
│   ├── prisma/             # Database schema and seeders
│   ├── src/
│   │   ├── auth/           # JWT, OTP, and OAuth logic
│   │   ├── mediasoup/      # WebRTC SFU Gateway
│   │   ├── signaling/      # Real-time WebSockets
│   │   └── feed/           # ML logic and vector search
├── ml-worker/              # Python AI/ML microservice
├── deploy/                 # Caddy edge configuration
├── scripts/                # dev/prod startup, database backup and restore
└── docs/                   # Deployment guide, readiness audit, legal reviews
```

---

## 📝 License
This project is open-source and available under the [MIT License](LICENSE).
