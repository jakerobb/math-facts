# Build the static site. Runs natively on the build host (the output is
# platform-independent). Base images are pinned by digest as well as tag;
# Renovate bumps both together.
FROM --platform=$BUILDPLATFORM node:26.14.0@sha256:7cac8c49096be811e6fd4b965ace0998580f863837b09ad882cc236c461ac48a AS build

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
