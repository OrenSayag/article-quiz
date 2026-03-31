FROM node:23-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

# Install all dependencies
FROM base AS deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/ui/package.json apps/ui/
RUN pnpm install --frozen-lockfile

# Build UI (static files)
FROM deps AS build-ui
COPY apps/ui apps/ui
RUN pnpm --filter ui build

# Build API (TypeScript → JS)
FROM deps AS build-api
COPY apps/api apps/api
RUN pnpm --filter api build
# pnpm deploy creates a standalone directory with real node_modules (no symlinks)
RUN pnpm --filter api deploy /app/api-deploy --prod --legacy

# Final image
FROM node:23-alpine
WORKDIR /app
COPY --from=build-api /app/api-deploy/node_modules ./node_modules
COPY --from=build-api /app/apps/api/dist/src ./dist
COPY --from=build-api /app/apps/api/drizzle ./drizzle
COPY --from=build-ui /app/apps/ui/dist ./public
COPY apps/api/package.json ./
COPY app.json ./

ENV NODE_ENV=production
EXPOSE 443

CMD ["node", "dist/index.js"]
