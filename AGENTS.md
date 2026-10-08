# Pingpong Social Media - AI Agent Guidelines

Welcome to the Pingpong Social Media project! This file defines the rules, conventions, and operational guidelines that all AI coding agents must follow when assisting with this codebase.

## 1. Core Operating Rules

- **Do not commit changes autonomously.** Never create a Git commit, push, or merge unless explicitly instructed by the user. Your role is to write and modify code, not to manage version control unless asked.
- **Follow the existing architecture and patterns.** Before implementing a new feature, first inspect the project's general structure, conventions, and established practices (NestJS in the server, React 19 in the client).
- **Reference similar implementations.** When adding or modifying a feature, look for existing modules, components, services, utilities, or patterns that solve similar problems and follow their approach where appropriate.
- **Prefer consistency over invention.** Reuse existing abstractions, utilities, conventions, and patterns instead of introducing new ones unnecessarily.
- **Understand before modifying.** Inspect relevant files and dependencies before making changes, especially when working in unfamiliar areas of the codebase.
- **Keep changes scoped.** Avoid unrelated refactoring or modifications unless they are necessary for the requested change. Fix only what the user asks you to fix.
- **Preserve existing behavior.** Do not change existing functionality unintentionally; identify and consider potential regressions.
- **Follow project-specific conventions.** Respect existing naming, file organization, coding style, testing patterns, dependency choices, and architectural boundaries.
- **Validate changes.** Run the appropriate tests, type checks, linters, builds, or other project validation commands after making changes when available (see the Validation section below).
- **Explain important decisions.** When the implementation deviates from an existing pattern or introduces a new pattern, clearly document the reasoning in your response.

## 2. Project Architecture & Tech Stack

This project is a monorepo containing a frontend client and a backend server. Ensure you are working in the correct directory when running commands.

### Frontend (`client/`)
- **Tech Stack:** React 19, TypeScript, Vite 7, Tailwind CSS v4, Zustand 5, React Query 5, React Router 7.
- **Styling:** Tailwind CSS v4. Do not introduce alternative CSS solutions or older Tailwind patterns.
- **Data Fetching:** Use Axios for HTTP requests and TanStack React Query for data fetching and caching.

### Backend (`server/`)
- **Tech Stack:** NestJS 11, TypeScript, Prisma ORM, PostgreSQL, Redis, Socket.IO, Mediasoup.
- **Structure:** Uses NestJS decorators and modules. Keep controllers lean and put business logic in services.
- **Database:** Prisma ORM. Schema is located at `server/prisma/schema.prisma`. 

## 3. Formatting and Linting

- **Biome is the primary linter and formatter.** Do not use ESLint or Prettier.
- Run Biome commands from the **root directory** (not inside `client/` or `server/`).
- To check for issues: `npx biome check .`
- To fix safe issues automatically: `npx biome check --write .`
- *Note:* Biome might report errors in `server/dist/` or `client/src/index.css` (Tailwind v4 syntax); ignore these.

## 4. Validation and Execution

After making changes, validate that the project still builds and tests pass.

### Server Validation
Run these commands from the `server/` directory:
```bash
cd server
npm run build    # Verify the server compiles correctly
npm run test     # Run unit tests to ensure no regressions
```

### Client Validation
Run these commands from the `client/` directory:
```bash
cd client
npm run build    # Verify the client compiles via TypeScript and Vite
```
*(Note: If the client build currently fails due to pre-existing Framer Motion type errors, focus on fixing your specific changes rather than unrelated build errors unless instructed to fix them.)*

### Prisma Guidelines
- Always run Prisma CLI commands from the `server/` directory.
- Before running `npx prisma generate`, ensure the schema (`server/prisma/schema.prisma`) includes the Prisma 7-safe output path: `output = "../node_modules/.prisma/client"`.
- Use `npx prisma migrate dev --name <name>` for schema changes.

## 5. Helpful Reminders

- Navigate to the appropriate folder (`client/` or `server/`) before installing NPM dependencies. Always verify dependencies in the local `package.json` before assuming a library is available.
- For AI/ML background tasks, look into the `ml-worker/` directory (Python, Redis Streams).
- WebSockets/WebRTC logic is handled via Socket.IO and Mediasoup gateways in the backend. Consult existing gateways before adding new real-time features.
