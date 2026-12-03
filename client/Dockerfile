# BuildKit sets BUILDPLATFORM automatically. Declaring it here also lets the classic builder
# (Docker without the buildx plugin) build the production target with
# --build-arg BUILDPLATFORM=linux/amd64.
ARG BUILDPLATFORM

# Development image used by docker-compose.yml. It has no --platform pin, so it builds with
# both BuildKit and the classic builder.
FROM node:22-alpine AS development

ARG APP_UID=10001
ARG APP_GID=10001

RUN apk add --no-cache shadow \
    && groupmod --gid "${APP_GID}" node \
    && usermod --uid "${APP_UID}" --gid "${APP_GID}" node \
    && chown -R node:node /home/node

WORKDIR /app
RUN chown node:node /app

COPY --chown=node:node package.json package-lock.json ./
USER node
# The checksum lets docker-compose.yml detect a stale node_modules volume.
RUN npm ci && sha256sum package-lock.json > node_modules/.package-lock.sha256

COPY --chown=node:node . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# The static bundle is architecture-independent, so it is built once on the build host's
# native platform and copied into each per-architecture Nginx image. This keeps multi-arch
# CI builds from running npm and Vite under emulation.
FROM --platform=$BUILDPLATFORM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL=/api
ARG VITE_SOCKET_BASE_URL
ARG VITE_SENTRY_DSN
ARG VITE_SENTRY_ENVIRONMENT=production
ARG VITE_SENTRY_RELEASE
ARG VITE_SENTRY_TRACES_SAMPLE_RATE=0.1
# Public origin such as https://pingpong.example.org, used for canonical, social-sharing,
# and sitemap URLs. Optional; leave empty when the domain is not known at build time.
ARG VITE_PUBLIC_SITE_URL

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_SOCKET_BASE_URL=${VITE_SOCKET_BASE_URL} \
    VITE_SENTRY_DSN=${VITE_SENTRY_DSN} \
    VITE_SENTRY_ENVIRONMENT=${VITE_SENTRY_ENVIRONMENT} \
    VITE_SENTRY_RELEASE=${VITE_SENTRY_RELEASE} \
    VITE_SENTRY_TRACES_SAMPLE_RATE=${VITE_SENTRY_TRACES_SAMPLE_RATE} \
    VITE_PUBLIC_SITE_URL=${VITE_PUBLIC_SITE_URL}

RUN npm run build

FROM nginx:1.29-alpine AS production

COPY --chown=nginx:nginx nginx.conf /etc/nginx/nginx.conf
COPY --from=build --chown=nginx:nginx /app/dist /usr/share/nginx/html

USER nginx

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
