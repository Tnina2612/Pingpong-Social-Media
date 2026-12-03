FROM node:22-bookworm-slim AS runtime-base

ARG APP_UID=10001
ARG APP_GID=10001

RUN groupmod --gid "${APP_GID}" node \
    && usermod --uid "${APP_UID}" --gid "${APP_GID}" node \
    && chown -R node:node /home/node

WORKDIR /app
RUN chown node:node /app

FROM runtime-base AS build-base

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        python-is-python3 \
        python3-pip \
    && rm -rf /var/lib/apt/lists/*

FROM build-base AS dependencies

COPY --chown=node:node package.json package-lock.json ./
USER node
# The checksum lets docker-compose.yml detect a stale node_modules volume.
RUN npm ci && sha256sum package-lock.json > node_modules/.package-lock.sha256

COPY --chown=node:node . .
RUN npx prisma generate

FROM dependencies AS development

# The Nest CLI watcher runs `ps` to stop the previous process on each rebuild. Without it,
# every code change crashes the watcher and Docker restarts the whole container.
USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends procps \
    && rm -rf /var/lib/apt/lists/*
USER node

EXPOSE 3000
EXPOSE 40000-40100/udp
EXPOSE 40000-40100/tcp

CMD ["npm", "run", "start:dev:docker"]

FROM dependencies AS build

RUN npm run build

# This target keeps the Prisma CLI for the one-shot production migration service.
FROM build AS migration

CMD ["npx", "prisma", "migrate", "deploy"]

FROM build AS production-dependencies

RUN npm prune --omit=dev

FROM runtime-base AS production

ENV NODE_ENV=production

COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json ./package.json

USER node

EXPOSE 3000
EXPOSE 40000-40100/udp
EXPOSE 40000-40100/tcp

CMD ["node", "dist/src/main.js"]
