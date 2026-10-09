# Pingpong - Social Media Platform (Beta)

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
* **Node.js** (v20+ recommended)
* **Python** (v3.10+)
* **PostgreSQL** (must have the `pgvector` extension enabled, or use Prisma Accelerate)
* **Redis** (running locally on port 6379 or remotely)

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/pingpong-social-media.git
cd pingpong-social-media
```

### Docker development setup

Run the development setup script. It creates only missing environment files, sets the Linux host UID/GID, validates Compose, and starts the stack:

```bash
./scripts/dev.sh

# Start detached, or create/validate env files without starting containers:
./scripts/dev.sh --detach
./scripts/dev.sh --setup-only
```

Review the generated files and fill in the required JWT, Google OAuth, mail, Cloudinary, and Sentry values. Existing application settings are preserved; on Linux, the script refreshes only the derived `LOCAL_UID` and `LOCAL_GID` values.

The stack exposes the client at `http://localhost:5173` and the API at `http://localhost:3000/api`. Database migrations run automatically before the backend starts. If WebRTC clients connect from another device, set `MEDIASOUP_ANNOUNCED_IP` in the root `.env.development` file to the Docker host's reachable IP.

Compose loads secrets and host-development defaults from each service's ignored `.env.development` file. It then loads the committed `.env.compose` file for the backend and ML worker. Those later files override only container-specific addresses such as `postgres` and `redis`; no duplicate `environment` block is needed in Compose.

All application containers run as non-root users. Development images build those users with `LOCAL_UID` and `LOCAL_GID`, so files created through bind mounts remain owned by the host developer. The dependency and model-cache volumes use new `*_nonroot` names so root-owned volumes from older versions cannot cause permission errors; the Hugging Face models are downloaded once into the new cache.

### Docker production setup

The production stack pulls immutable application images published by GitHub Actions, serves the Vite bundle through Caddy and unprivileged Nginx, runs database migrations as a one-shot image, and does not expose PostgreSQL or Redis ports to the host. Caddy obtains and renews the public TLS certificate automatically.

```bash
./scripts/prod.sh

# On the first run, replace every placeholder in the generated files, then rerun:
./scripts/prod.sh

# Validate without starting containers:
./scripts/prod.sh --setup-only
```

The production script enforces mode `600` on its env files, never overwrites their contents, rejects placeholder credentials and example addresses, requires an immutable `sha-*` image tag, validates Compose, pulls the release images, and starts the production stack in detached mode.

Set `APP_DOMAIN` to a public DNS name whose A record points to the host's reserved public IP. Only Caddy publishes ports 80 and 443; Nginx proxies `/api` and Socket.IO to the private backend service. Public `VITE_*` values are embedded by the image workflow from GitHub repository variables and are visible in the browser; never place secrets in them.

The included production stack runs PostgreSQL and Redis in private containers. For managed infrastructure, replace `DATABASE_URL` and `REDIS_URL` in the service production env files and adapt the deployment manifest to omit the corresponding bundled services. `MEDIASOUP_ANNOUNCED_IP` must be changed to the deployment's publicly reachable address, and TCP/UDP ports 40000-40100 must be allowed by the host firewall.

See [the cloud VM deployment guide](docs/deployment.md) for AWS EC2 and Oracle Cloud Compute setup, DNS, firewall rules, release deployment, verification, backup, and rollback.

### 2. Backend Setup
```bash
cd server
npm install

# Set up development environment variables
cp .env.development.example .env.development
# Edit .env.development with your database, Redis, and Cloudinary values

# Push schema to database and generate Prisma Client
npx prisma db push --accept-data-loss
npx prisma generate

# Start the NestJS backend
npm run start:dev
```

### 3. Frontend Setup
```bash
# In a new terminal split
cd client
npm install

# Set up development environment variables
cp src/config/.env.development.example src/config/.env.development
# Verify VITE_API_BASE_URL points to http://localhost:3000/api

# Start the Vite development server
npm run dev
```

### 4. ML Worker Setup (Optional but recommended for Feed functionality)
```bash
# In a new terminal split
cd ml-worker

# Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate  # Or .venv\Scripts\activate on Windows

# Install dependencies
pip install -r requirements.txt

# Start the Redis Stream consumer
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
└── PROJECT_STATUS.md       # Detailed roadmap and completion matrices
```

---

## 📝 License
This project is open-source and available under the [MIT License](LICENSE).
