# Build the static site. Runs natively on the build host (the output is
# platform-independent). Base images are pinned by digest as well as tag;
# Renovate bumps both together.
FROM --platform=$BUILDPLATFORM node:26.15.1@sha256:f7efbd697621b9f37c18767f5e02f116b2301818fb967b56ee7c049fa5d64be4 AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Serve it with nginx as a non-root user. There's no backend: the app keeps
# everything it remembers in the browser's localStorage.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/

EXPOSE 8080
