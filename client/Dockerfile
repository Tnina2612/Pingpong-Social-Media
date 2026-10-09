FROM --platform=$BUILDPLATFORM node:22-alpine AS development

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
RUN npm ci

COPY --chown=node:node . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM development AS build

ARG VITE_API_BASE_URL=/api
ARG VITE_SOCKET_BASE_URL
ARG VITE_SENTRY_DSN
ARG VITE_SENTRY_ENVIRONMENT=production
ARG VITE_SENTRY_RELEASE
ARG VITE_SENTRY_TRACES_SAMPLE_RATE=0.1

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_SOCKET_BASE_URL=${VITE_SOCKET_BASE_URL} \
    VITE_SENTRY_DSN=${VITE_SENTRY_DSN} \
    VITE_SENTRY_ENVIRONMENT=${VITE_SENTRY_ENVIRONMENT} \
    VITE_SENTRY_RELEASE=${VITE_SENTRY_RELEASE} \
    VITE_SENTRY_TRACES_SAMPLE_RATE=${VITE_SENTRY_TRACES_SAMPLE_RATE}

RUN npm run build

FROM nginx:1.29-alpine AS production

COPY --chown=nginx:nginx nginx.conf /etc/nginx/nginx.conf
COPY --from=build --chown=nginx:nginx /app/dist /usr/share/nginx/html

USER nginx

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
