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

Create the local environment files before starting the stack:

```bash
cp server/.env.example server/.env
cp client/src/config/.env.example client/src/config/.env
cp ml-worker/.env.example ml-worker/.env

# Fill in the required JWT, Google OAuth, mail, and Cloudinary values.
docker compose up --build
```

The stack exposes the client at `http://localhost:5173` and the API at
`http://localhost:3000/api`. Database migrations run automatically before the
backend starts. If WebRTC clients connect from another device, set
`MEDIASOUP_ANNOUNCED_IP` in a root `.env` file to the Docker host's reachable IP.

### 2. Backend Setup
```bash
cd server
npm install

# Setup environment variables
cp .env.example .env
# Edit .env with your PostgreSQL/Prisma database URL, Redis URL, and Cloudinary keys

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

# Setup environment variables
cp src/config/.env.example src/config/.env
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
   # Ensure SQLALCHEMY_DB_URL is set in ml-worker/.env with a direct PostgreSQL connection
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
