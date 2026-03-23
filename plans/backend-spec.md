# Backend Spec — Article Quiz (Lean MVP)

Companion to `ui-spec.md`. Covers database schema, API endpoints, async processing, and architecture decisions.

**Stack:** Hono + Drizzle ORM + PostgreSQL + Auth.js + Zod OpenAPI

---

## Database Schema

Extends the existing auth tables (`users`, `accounts`, `sessions`, `verification_tokens`).

### New Tables

```sql
-- Projects (workspaces)
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_user_id ON projects(user_id);

-- Collections (within projects)
CREATE TABLE collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  questions_per_article INT NOT NULL DEFAULT 5,
  sort_order INT NOT NULL DEFAULT 0,
  is_template BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_collections_project_id ON collections(project_id);

-- URLs within collections (join table — same URL can exist in multiple collections)
CREATE TABLE collection_urls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title TEXT,
  status TEXT NOT NULL DEFAULT 'processing', -- 'processing' | 'generated' | 'error'
  error_message TEXT,
  article_markdown TEXT,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(collection_id, url)
);

CREATE INDEX idx_collection_urls_collection_id ON collection_urls(collection_id);

-- Quizzes (one per URL, shared across collections via url)
-- Keyed by normalized URL so the same article isn't re-generated
CREATE TABLE quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL,
  url_hash TEXT NOT NULL, -- SHA-256 of normalized URL for fast lookup
  questions_per_article INT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(url_hash, questions_per_article)
);

CREATE INDEX idx_quizzes_url_hash ON quizzes(url_hash);

-- Questions (belong to a quiz)
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  options JSONB NOT NULL,          -- string[]
  correct_index INT NOT NULL,
  explanation TEXT NOT NULL,
  source_quote TEXT NOT NULL,
  source_url TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_questions_quiz_id ON questions(quiz_id);

-- Quiz attempts (snapshot of questions at quiz start)
CREATE TABLE quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  questions_snapshot JSONB NOT NULL, -- frozen Question[] at start
  answers JSONB NOT NULL DEFAULT '[]', -- { questionId, selectedIndex }[]
  score INT,
  total INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress', -- 'in_progress' | 'completed' | 'abandoned'
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_quiz_attempts_user_id ON quiz_attempts(user_id);
CREATE INDEX idx_quiz_attempts_collection_id ON quiz_attempts(collection_id);

-- Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- 'quiz_ready' | 'import_complete' | 'generation_failed'
  message TEXT NOT NULL,
  link_to TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_id_read ON notifications(user_id, read);

-- Deep explanations cache (per question per attempt)
CREATE TABLE deep_explanations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL,
  explanation TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(attempt_id, question_id)
);
```

### Existing Table Changes

```sql
-- Add to users table
ALTER TABLE users ADD COLUMN default_project_id UUID REFERENCES projects(id);
```

---

## Collection Generation Status Derivation

The collection's quiz generation status is **computed, not stored**. Derived from its `collection_urls` statuses:

| URL statuses | Collection status |
|---|---|
| All `generated` | `ready` |
| Any `processing`, none `error` | `generating` |
| Mix of `generated` + `error` (none `processing`) | `partial` |
| All `error` | `error` |
| No URLs | `ready` (empty collection, Start Quiz disabled by question count = 0) |

Backend computes this in a single query and returns it as a computed field on the collection response.

---

## API Modules

All endpoints under `/api`. Follow existing module pattern: `index.ts` (routes), `openapi.ts` (route defs), `dto.ts` (schemas), `methods/` (business logic).

### Projects Module (`/api/projects`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/projects` | Required | List user's projects |
| POST | `/projects` | Required | Create project |
| PATCH | `/projects/:id` | Required | Rename project |
| DELETE | `/projects/:id` | Required | Delete project (cascades collections) |

### Collections Module (`/api/collections`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/projects/:projectId/collections` | Required | List collections in project (ordered by `sort_order`) |
| POST | `/projects/:projectId/collections` | Required | Create collection |
| PATCH | `/collections/:id` | Required | Update name, questionsPerArticle |
| DELETE | `/collections/:id` | Required | Delete collection |
| POST | `/collections/:id/duplicate` | Required | Duplicate collection within same project |
| POST | `/collections/:id/move` | Required | Move collection to different project |
| PATCH | `/collections/:id/reorder` | Required | Update sort_order (batch update) |

### Collection URLs Module (`/api/collections/:id/urls`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/collections/:id/urls` | Required | List URLs with statuses. Supports `?search=` query param |
| POST | `/collections/:id/urls` | Required | Add URL (triggers async generation) |
| POST | `/collections/:id/urls/import` | Required | Bulk import URLs (triggers async generation for each) |
| DELETE | `/collections/:id/urls/:urlId` | Required | Remove URL from collection |
| POST | `/collections/:id/urls/:urlId/retry` | Required | Retry failed generation |
| POST | `/collections/:id/regenerate` | Required | Regenerate all quizzes |

### Quiz Module (`/api/collections/:id/quiz`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/collections/:id/quiz/start` | Required | Start quiz — snapshots questions, returns `QuizAttempt` with `questions_snapshot` |
| PATCH | `/quiz-attempts/:attemptId/answer` | Required | Submit answer for a question |
| POST | `/quiz-attempts/:attemptId/complete` | Required | Complete quiz — calculates score |
| GET | `/quiz-attempts/:attemptId` | Required | Get attempt (for review) |
| POST | `/quiz-attempts/:attemptId/explain` | Required | Generate deep explanation for a question (async AI call, cached) |

### Quiz History Module (`/api/history`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/history` | Required | List completed attempts grouped by collection. Supports `?collectionId=` filter |
| GET | `/history/stats` | Required | Dashboard stats: quizzes taken, avg score, collection count |
| GET | `/history/trend` | Required | Score trend data for sparkline chart |

### Notifications Module (`/api/notifications`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/notifications` | Required | List notifications (paginated, newest first) |
| POST | `/notifications/mark-read` | Required | Mark all as read |
| POST | `/notifications/:id/mark-read` | Required | Mark single as read |

### Templates Module (`/api/templates`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/templates` | Public | List available templates (with article/question counts) |
| POST | `/templates/:id/clone` | Required | Clone template into user's project |

### Chat Module (`/api/chat`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/chat/message` | Required | Send message with context (projectId, collectionId). Returns AI response + actions taken |

---

## Async Processing — Quiz Generation Pipeline

Quiz generation is a multi-step async process. Uses a **simple in-process job queue** for MVP (upgrade to BullMQ/Redis later if needed).

### Flow

```
User adds URL
    │
    ▼
POST /collections/:id/urls
    │ Returns 201 immediately (optimistic)
    │ Enqueues generation job
    ▼
Job: Fetch Article (Jina Reader API)
    │ Updates collection_url.status → still 'processing'
    │ Stores article_markdown
    ▼
Job: Check Quiz Cache
    │ Lookup quizzes table by url_hash + questions_per_article
    │ If exists → link and skip generation
    ▼
Job: Generate Quiz (Claude API)
    │ Sends article_markdown + prompt
    │ Parses response into questions
    │ Stores in quizzes + questions tables
    │ Updates collection_url.status → 'generated'
    ▼
Job: Check Collection Completion
    │ If all URLs in collection are 'generated':
    │   → Create 'quiz_ready' notification for user
    │ If this URL failed:
    │   → Update status → 'error', store error_message
    │   → If all URLs resolved (mix of generated/error):
    │     → Create 'generation_failed' notification
```

### Real-Time Status Updates

**Server-Sent Events (SSE)** for real-time status pushes. Single endpoint:

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/events` | Required | SSE stream scoped to user |

Events pushed:

| Event | Payload | Trigger |
|---|---|---|
| `url_status_changed` | `{ collectionId, urlId, status, questionCount? }` | URL generation completes or fails |
| `collection_status_changed` | `{ collectionId, status }` | Derived status changes |
| `notification_created` | `{ notification }` | New notification |

Frontend subscribes on app load, reconnects on disconnect. Falls back to polling (GET collection with statuses) if SSE unavailable.

---

## Guest Mode — Backend

### Guest User Creation

On first visit without auth cookie, the frontend calls `POST /api/auth/guest`. Backend:

1. Creates a `users` row with `is_guest: true`, `guest_id: <uuid from localStorage>`
2. Creates a default project (`name: "My Project"`)
3. Returns JWT session token (same as authenticated users)

Guest users are real user rows — all queries work the same way. No special-casing in business logic.

### Guest → Account Migration

On `POST /api/auth/register` with an active guest session:

1. Update user row: `is_guest: false`, set `email`, `hashed_password`, `name`
2. Keep all existing data (projects, collections, URLs, quizzes)
3. Clear `guest_id`
4. Return new JWT session

### Guest Cleanup

Cron job (daily): delete guest users where `last_active_at < now() - 30 days` (cascade deletes all data).

Add to users table:

```sql
ALTER TABLE users ADD COLUMN last_active_at TIMESTAMPTZ DEFAULT now();
```

Update `last_active_at` on every authenticated request (throttled to once per hour to avoid write pressure).

---

## Chat Backend

Uses Claude API with tool use for structured actions.

### Architecture

```
POST /api/chat/message
  { message, context: { projectId, collectionId? } }
    │
    ▼
Chat Service
  │ Builds system prompt with context
  │ Includes available tools
  │ Calls Claude API
    │
    ▼
Tool Execution (if Claude calls tools)
  │ create_collection({ name, projectId })
  │ add_urls({ collectionId, urls })
  │ search_articles({ topic, count })
    │
    ▼
Response
  { message, actions: [{ type, result }] }
```

### Tools Available to Claude

| Tool | Parameters | Action |
|---|---|---|
| `create_collection` | `name`, `projectId` | Creates collection, returns ID |
| `add_urls` | `collectionId`, `urls[]` | Adds URLs, triggers generation |
| `search_articles` | `topic`, `count` | Uses search API to find relevant article URLs |

### Chat History

Stored in-memory per session for MVP. Not persisted to database. Each new chat panel open starts fresh (context-aware greeting based on current route, but no conversation history across sessions).

---

## Progress Pie Calculation

### Per-Collection (Collection View)

Weighted average of last 3 completed attempts for that collection:

```sql
SELECT score, total
FROM quiz_attempts
WHERE collection_id = :id AND user_id = :userId AND status = 'completed'
ORDER BY completed_at DESC
LIMIT 3;
```

Weights: most recent = 3, second = 2, third = 1. Formula:

```
weighted_score = (a1.score * 3 + a2.score * 2 + a3.score * 1) / (a1.total * 3 + a2.total * 2 + a3.total * 1)
```

If no attempts: return `null` (UI shows "Not started").

### Trend Arrow

Compare current weighted average to previous (attempts 2-4). If diff > 5%: ↑. If diff < -5%: ↓. Otherwise: →.

### Dashboard Average Score

Simple average across all completed attempts for the user (no weighting):

```sql
SELECT AVG(score::float / total) as avg_score
FROM quiz_attempts
WHERE user_id = :userId AND status = 'completed';
```

---

## Notification Triggers

| Event | Notification Type | Message Template | Link |
|---|---|---|---|
| All URLs in collection reach `generated` | `quiz_ready` | "{collection.name} quiz ready — {totalQuestions} questions" | `/collections/:id` |
| Bulk import completes | `import_complete` | "Import complete — {collection.name} ({urlCount} links)" | `/collections/:id` |
| Any URL reaches `error` and no more `processing` | `generation_failed` | "Quiz generation failed for {collection.name}" | `/collections/:id` |

Notifications are created server-side after the triggering event. Pushed to the client via SSE.

---

## Template Cloning

`POST /api/templates/:id/clone`:

1. Copy the template collection row (new ID, user's project, `is_template: false`)
2. Copy all `collection_urls` rows (link to same URLs)
3. Link to existing `quizzes` records (no re-generation — quizzes are shared by URL hash)
4. Return the new collection

Templates have pre-generated quizzes, so the cloned collection immediately has `status: ready` on all URLs.

---

## Offline Sync

### Quiz Answer Sync

When the frontend comes back online, it sends pending answers:

`PATCH /api/quiz-attempts/:attemptId/sync`

```json
{
  "answers": [
    { "questionId": "...", "selectedIndex": 2 },
    { "questionId": "...", "selectedIndex": 0 }
  ]
}
```

Backend merges with existing answers (last-write-wins per question). If attempt was already completed, reject sync.

---

## Onboarding State

Tracked via computed checks, not a separate table:

| Step | Check |
|---|---|
| Create a project | `projects` count > 0 (always true after registration) |
| Create a collection | `collections` count > 0 (for non-template collections) |
| Take your first quiz | `quiz_attempts` count > 0 where `status = 'completed'` |
| Review your results | `quiz_attempts` count > 0 where `status = 'completed'` AND user has visited review route (tracked via `users.has_reviewed` boolean) |

`GET /api/onboarding/status` returns `{ steps: [{ key, label, completed }], dismissed }`.

Add to users table:

```sql
ALTER TABLE users ADD COLUMN has_reviewed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN onboarding_dismissed BOOLEAN NOT NULL DEFAULT false;
```

---

## Authorization

All endpoints (except `/templates`, `/auth/*`, `/health`) require authenticated session.

**Ownership checks:** Every query filters by `user_id` to prevent cross-user access. For nested resources:

```
collection → project → user_id
collection_url → collection → project → user_id
quiz_attempt → user_id (direct)
notification → user_id (direct)
```

Middleware extracts `userId` from JWT session (`c.get('auth').userId`) and passes it down. No admin roles for MVP.

---

## Rate Limits

| Scope | Window | Max Requests |
|---|---|---|
| Global | 15 min | 100 |
| Auth endpoints | 15 min | 10 |
| Quiz generation (per user) | 1 min | 10 URLs |
| Chat messages (per user) | 1 min | 20 |
| Deep explanation (per user) | 1 min | 10 |

---

## External Services

| Service | Purpose | Env Var |
|---|---|---|
| Jina Reader API | Fetch article content as markdown | `JINA_API_KEY` |
| Claude API (Anthropic) | Generate quiz questions + deep explanations + chat | `ANTHROPIC_API_KEY` |
| Search API (for chat) | Find article URLs by topic | `SEARCH_API_KEY` (Tavily or similar) |

---

## New Modules Directory Structure

```
modules/
├── auth/           # existing
├── user/           # existing
├── guest/          # existing
├── health/         # existing
├── common/         # existing
├── projects/
│   ├── index.ts
│   ├── openapi.ts
│   ├── dto.ts
│   └── methods/
│       ├── create-project.ts
│       ├── list-projects.ts
│       ├── update-project.ts
│       └── delete-project.ts
├── collections/
│   ├── index.ts
│   ├── openapi.ts
│   ├── dto.ts
│   └── methods/
│       ├── create-collection.ts
│       ├── list-collections.ts
│       ├── update-collection.ts
│       ├── delete-collection.ts
│       ├── duplicate-collection.ts
│       ├── move-collection.ts
│       └── reorder-collections.ts
├── collection-urls/
│   ├── index.ts
│   ├── openapi.ts
│   ├── dto.ts
│   └── methods/
│       ├── add-url.ts
│       ├── import-urls.ts
│       ├── list-urls.ts
│       ├── remove-url.ts
│       ├── retry-generation.ts
│       └── regenerate-all.ts
├── quiz/
│   ├── index.ts
│   ├── openapi.ts
│   ├── dto.ts
│   └── methods/
│       ├── start-quiz.ts
│       ├── submit-answer.ts
│       ├── complete-quiz.ts
│       ├── get-attempt.ts
│       ├── sync-answers.ts
│       └── deep-explain.ts
├── history/
│   ├── index.ts
│   ├── openapi.ts
│   ├── dto.ts
│   └── methods/
│       ├── list-history.ts
│       ├── get-stats.ts
│       └── get-trend.ts
├── notifications/
│   ├── index.ts
│   ├── openapi.ts
│   ├── dto.ts
│   └── methods/
│       ├── list-notifications.ts
│       └── mark-read.ts
├── templates/
│   ├── index.ts
│   ├── openapi.ts
│   ├── dto.ts
│   └── methods/
│       ├── list-templates.ts
│       └── clone-template.ts
├── chat/
│   ├── index.ts
│   ├── openapi.ts
│   ├── dto.ts
│   └── methods/
│       └── send-message.ts
├── events/
│   ├── index.ts          # SSE endpoint
│   └── event-emitter.ts  # In-process event bus
└── onboarding/
    ├── index.ts
    ├── openapi.ts
    └── methods/
        └── get-status.ts
```

---

## Job Queue (MVP)

Simple in-process queue using an event emitter + promise queue. No Redis dependency for MVP.

```typescript
// services/job-queue.ts
class JobQueue {
  async enqueue(job: Job): Promise<void>;
  // Processes jobs sequentially per user (parallel across users)
  // Retries failed jobs 3 times with exponential backoff
  // Logs failures to structured logger
}

type Job =
  | { type: 'fetch_article'; urlId: string; url: string }
  | { type: 'generate_quiz'; urlId: string; articleMarkdown: string }
  | { type: 'check_collection_completion'; collectionId: string };
```

Upgrade path: replace with BullMQ + Redis when concurrency or persistence is needed.
