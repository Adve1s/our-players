# The API image (S10b). Built on the owner's machine by deploy/deploy.sh; see docs/DEPLOY.md.
FROM node:24-trixie-slim AS build
WORKDIR /app
RUN corepack enable
# The mobile manifest only lets the frozen lockfile match; --filter keeps its dependencies out.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/mobile/package.json apps/mobile/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter @our-players/server...
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/server/src apps/server/src
COPY apps/server/scripts apps/server/scripts
RUN pnpm --filter @our-players/server build

# Node and the libraries it needs, no shell or package manager: `docker compose exec api sh` doesn't work.
FROM gcr.io/distroless/nodejs24-debian13:nonroot
# deploy.sh finds this project's untagged images by it.
LABEL app=our-players
# Bundled files find their data at ../../, as src/db and src/nationality do in the repo.
COPY apps/server/drizzle /app/drizzle
COPY apps/server/data /app/data
COPY --from=build /app/apps/server/dist/server /app/dist/server
# The base has node outside PATH and as its entrypoint; this way `node <file>` works as in any Node image.
# The two thresholds (128 KB, glibc's starting value, here fixed) give a large upstream response's memory back to the
# host once it is read; glibc otherwise raises them after the first one and keeps some 20 MB for good. One arena, or
# each of Node's threads keeps freed memory of its own (about 9 MB more).
ENV NODE_ENV=production PATH=/nodejs/bin:/usr/bin:/bin \
  MALLOC_MMAP_THRESHOLD_=131072 MALLOC_TRIM_THRESHOLD_=131072 MALLOC_ARENA_MAX=1
WORKDIR /app/dist/server
EXPOSE 3001
ENTRYPOINT []
# V8's default keeps up to 16 MB halves for new objects; 8 saves about 10 MB, and below that requests get slower.
CMD ["node", "--max-semi-space-size=8", "main.mjs"]
