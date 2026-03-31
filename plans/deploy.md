# Deployment Plan — Dokku

Target: Dokku server at `ssh osdokku`

## Architecture

```
                    ┌──────────────────────────────┐
                    │          Dokku Host           │
                    │                               │
  HTTPS ──────────► │  nginx (Dokku-managed SSL)    │
                    │     └── quiz.domain.com       │
                    │           │                    │
                    │           ▼                    │
                    │  article-quiz (Node.js)        │
                    │     ├── /api/*  → Hono routes  │
                    │     └── /*     → static files  │
                    │                               │
                    │  postgres (Dokku plugin)       │
                    │  redis (Dokku plugin)          │
                    └──────────────────────────────┘
```

Single Dokku app: `article-quiz`. The Hono API serves both API routes and the UI static files from the same process. No nginx container, no inter-service networking.

---

## Prerequisites

```bash
ssh osdokku

# Install plugins (if not already present)
sudo dokku plugin:install https://github.com/dokku/dokku-postgres.git postgres
sudo dokku plugin:install https://github.com/dokku/dokku-redis.git redis
sudo dokku plugin:install https://github.com/dokku/dokku-letsencrypt.git letsencrypt
```

---

## Step 1 — Create App & Services

```bash
ssh osdokku

dokku apps:create article-quiz

# Postgres
dokku postgres:create article-quiz-db
dokku postgres:link article-quiz-db article-quiz
# ^ Sets DATABASE_URL automatically

# Redis
dokku redis:create article-quiz-redis
dokku redis:link article-quiz-redis article-quiz
# ^ Sets REDIS_URL automatically
```

---

## Step 2 — Configure Environment Variables

```bash
ssh osdokku

dokku config:set article-quiz \
  AUTH_SECRET="$(openssl rand -base64 32)" \
  AUTH_URL="https://YOUR_DOMAIN.com" \
  FRONTEND_URL="https://YOUR_DOMAIN.com" \
  NODE_ENV="production" \
  PORT="5000" \
  JINA_API_KEY="your-jina-key" \
  ANTHROPIC_API_KEY="your-anthropic-key"

# Optional
dokku config:set article-quiz \
  CRON_SECRET="$(openssl rand -base64 16)" \
  BETA_ALLOWED_EMAILS="user1@example.com,user2@example.com"
```

> `AUTH_URL` and `FRONTEND_URL` are the same since it's a single app.

---

## Step 3 — Configure Dockerfile

```bash
ssh osdokku
dokku builder-dockerfile:set article-quiz dockerfile-path Dockerfile
```

---

## Step 4 — Code Changes Required

### 4a. Create root `Dockerfile`

Single multi-stage build that compiles both apps and bundles them:

```dockerfile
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

# Production deps (API only)
FROM base AS prod-deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter api --prod

# Final image
FROM node:23-alpine
WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build-api /app/apps/api/dist ./dist
COPY --from=build-ui /app/apps/ui/dist ./public
COPY apps/api/package.json ./

ENV NODE_ENV=production
EXPOSE 5000

CMD ["node", "dist/index.js"]
```

### 4b. Add `PORT` to config.ts

```typescript
// In envalid:
PORT: num({ default: 5000 }),

// In config object:
server: {
  port: env.PORT,
  // ...existing fields
},
```

### 4c. Serve static files from Hono API

Add to `apps/api/src/index.ts`, after all API routes but before the catch-all:

```typescript
import { serveStatic } from '@hono/node-server/serve-static';
import path from 'node:path';

// Serve UI static files
app.use('/*', serveStatic({ root: './public' }));

// SPA fallback — serve index.html for non-API, non-file routes
app.get('*', serveStatic({ root: './public', path: 'index.html' }));
```

This makes the API serve:
- `/api/*` → Hono API routes (matched first)
- `/assets/*`, `/favicon.ico`, etc. → static files from Vite build
- `/*` (everything else) → `index.html` (SPA client-side routing)

### 4d. Update CORS

Since UI and API share the same origin, CORS is no longer needed for same-origin requests. The existing CORS config still works (FRONTEND_URL = same domain), but you could simplify if desired.

---

## Step 5 — Configure Domain & SSL

```bash
ssh osdokku

dokku domains:set article-quiz YOUR_DOMAIN.com

dokku letsencrypt:set article-quiz email your@email.com
dokku letsencrypt:enable article-quiz
```

---

## Step 6 — Deploy

```bash
# Add Dokku remote (one-time)
git remote add dokku dokku@osdokku:article-quiz

# Deploy
git push dokku main
```

---

## Step 7 — Run Database Migrations

```bash
ssh osdokku dokku run article-quiz npx drizzle-kit migrate
```

---

## Post-Deploy Verification

```bash
# App status
ssh osdokku dokku ps:report article-quiz

# Logs
ssh osdokku dokku logs article-quiz --tail

# Test
curl https://YOUR_DOMAIN.com/api/health
curl https://YOUR_DOMAIN.com  # should return index.html
```

---

## Ongoing Operations

```bash
# Deploy
git push dokku main

# Logs
ssh osdokku dokku logs article-quiz -t

# DB migrations
ssh osdokku dokku run article-quiz npx drizzle-kit migrate

# Restart
ssh osdokku dokku ps:restart article-quiz

# Backup database
ssh osdokku dokku postgres:export article-quiz-db > backup.sql

# Redis CLI
ssh osdokku dokku redis:connect article-quiz-redis
```

---

## Environment Variable Reference

| Variable | Required | Set By | Notes |
|----------|----------|--------|-------|
| `DATABASE_URL` | Yes | `dokku postgres:link` | Auto-set |
| `REDIS_URL` | Yes | `dokku redis:link` | Auto-set |
| `AUTH_SECRET` | Yes | Manual | `openssl rand -base64 32` |
| `AUTH_URL` | Yes | Manual | `https://YOUR_DOMAIN.com` |
| `FRONTEND_URL` | Yes | Manual | Same as AUTH_URL |
| `PORT` | Yes | Manual | `5000` (Dokku default) |
| `NODE_ENV` | Yes | Manual | `production` |
| `JINA_API_KEY` | Yes | Manual | Article fetching |
| `ANTHROPIC_API_KEY` | Yes | Manual | Quiz generation |
| `CRON_SECRET` | Optional | Manual | Guest cleanup cron |
| `BETA_ALLOWED_EMAILS` | Optional | Manual | Comma-separated allow list |

---

## Code Changes Checklist

- [ ] Create root `Dockerfile` (monorepo build → single image with API + UI static files)
- [ ] Add `PORT` env var to `config.ts` (`num({ default: 5000 })`) and wire to `config.server.port`
- [ ] Add static file serving to `index.ts` (serve `./public` + SPA fallback)
- [ ] Add `.dockerignore` (exclude `node_modules`, `dist`, `.env*`, `.git`)
