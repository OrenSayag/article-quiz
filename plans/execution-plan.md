# Execution Plan — Article Quiz MVP

Incremental, feature-driven phases. Each phase delivers a working feature end-to-end (backend + frontend). Later phases build on earlier ones but each phase is independently deployable.

---

## Phase 0 — Foundation

**Goal:** Extend existing stack with shared infrastructure needed by all features.

### Backend
- [x] DB migration: `projects` table
- [x] DB migration: `collections` table
- [x] DB migration: `collection_urls` table
- [x] DB migration: `quizzes` + `questions` tables
- [x] DB migration: `quiz_attempts` table
- [x] DB migration: add `default_project_id`, `last_active_at`, `has_reviewed`, `onboarding_dismissed` to `users`
- [x] Drizzle schema definitions for all new tables
- [x] Projects module: CRUD endpoints (list, create, rename, delete)
- [x] Auto-create default project on user registration
- [x] Auto-create default project on guest login
- [x] Ownership middleware helper (userId extraction + ownership check pattern)

### Frontend
- [x] Install new dependencies: `@dnd-kit/core`, `@dnd-kit/sortable`, `@tanstack/react-virtual`, `react-circular-progressbar`
- [x] Install shadcn components: `dropdown-menu`, `context-menu`, `dialog`, `progress`, `badge`, `scroll-area`, `select`, `textarea`, `radio-group`
- [x] Create `services/projects/` (project-queries.ts, project-types.ts)
- [x] Create `AppShell` layout (app rail + top bar + sidebar slot + main content outlet)
- [x] Create `AppRail` component (desktop icon rail / mobile bottom tab bar)
- [x] Create `TopBar` component (project dropdown + avatar)
- [x] Create `QuizLayout` (empty full-screen layout for quiz routes)
- [x] Update route config in `main.tsx` with new layout structure
- [x] Feature flag system (`lib/feature-flags.ts`)
- [x] `useOnlineStatus` hook

**Deliverable:** New app shell renders with project dropdown (create/switch projects). Existing auth and dashboard still work. Collection sidebar is empty placeholder.

---

## Phase 1 — Collections CRUD

**Goal:** Users can create, view, rename, delete, reorder, and browse collections in the sidebar.

### Backend
- [x] Collections module: list collections for project (ordered by `sort_order`)
- [x] Collections module: create collection
- [x] Collections module: update collection (name, questionsPerArticle)
- [x] Collections module: delete collection
- [x] Collections module: reorder collections (batch `sort_order` update)
- [x] Collections module: duplicate collection
- [x] Collections module: move collection to different project

### Frontend
- [x] Create `services/collections/` (collection-queries.ts, collection-types.ts)
- [x] Create `CollectionSidebar` component
  - [x] Flat list of collections
  - [x] Search input (client-side filter)
  - [x] [+] new collection button (inline name input)
  - [x] Selected state (left border + background tint)
  - [x] Drag reorder with @dnd-kit (optimistic reorder mutation)
  - [x] Context menu (right-click desktop / long-press mobile): Duplicate, Rename, Move, Delete
  - [x] Mobile: render as drawer via hamburger
- [x] Create `CollectionPage` (placeholder — shows collection name, edit pencil, empty URL list)
- [x] Create `InlineEdit` component (pencil icon → input field → save/cancel)
- [x] Delete confirmation dialog
- [x] Move collection dialog (project picker)
- [x] Wire sidebar to route: clicking collection navigates to `/collections/:id`

**Deliverable:** Users can create collections, see them in sidebar, reorder via drag, rename inline, delete, duplicate, move between projects. Clicking a collection shows a placeholder detail view.

---

## Phase 2 — URL Management + Quiz Generation Pipeline

**Goal:** Users can add URLs to collections and see quizzes auto-generate.

### Backend
- [x] Collection URLs module: list URLs with statuses
- [x] Collection URLs module: add URL (format validation, duplicate check)
- [x] Collection URLs module: remove URL
- [x] Collection URLs module: retry failed generation
- [x] Collection URLs module: regenerate all
- [x] In-process job queue (`services/job-queue.ts`)
- [x] Job: Jina Reader API integration (fetch article markdown)
- [x] Job: Claude API integration (generate quiz questions from markdown)
- [x] Quiz generation prompt (multiple choice, source quotes, explanations)
- [x] Quiz cache: check `quizzes` table by URL hash before generating
- [x] Job: update `collection_url` status on completion/failure
- [x] Collection status derivation (computed from URL statuses)
- [x] SSE endpoint (`/api/events`) — user-scoped event stream
- [x] Emit `url_status_changed` and `collection_status_changed` events

### Frontend
- [x] Create `services/collection-urls/` (collection-url-queries.ts, collection-url-types.ts)
- [x] Create `services/events/sse-client.ts` (SSE connection manager)
- [x] SSE → React Query invalidation bridge in `AuthenticatedLayout`
- [x] Complete `CollectionPage`:
  - [x] URL add input with inline validation (format, duplicate)
  - [x] Optimistic URL add (appears immediately with ⏳)
  - [x] URL list with status icons (✅ generated + count, ⏳ generating, ❌ error + retry)
  - [x] URL remove with undo toast (5s)
  - [x] URL search/filter input with count label
  - [x] Virtual scrolling for 30+ URLs
  - [x] Questions per article dropdown
  - [x] Regenerate All button
  - [x] Collection status label in header (generating/ready/partial/error)
  - [x] Progress pie placeholder (shows "Not started" — no quiz data yet)
  - [x] Start Quiz button (disabled until `ready`)

**Deliverable:** Users add URLs, see real-time generation progress via SSE, view generated question counts per URL. Full URL management (add/remove/retry/regenerate). Collection shows computed status.

---

## Phase 3 — Quiz Taking

**Goal:** Users can take a quiz, answer questions, see results, and review answers.

### Backend
- [x] Quiz module: start quiz (snapshot questions, randomize, return attempt)
- [x] Quiz module: submit answer
- [x] Quiz module: complete quiz (calculate score)
- [x] Quiz module: get attempt (for review)
- [x] DB migration: `deep_explanations` table
- [x] Quiz module: deep explain (Claude API call, cached in `deep_explanations`)

### Frontend
- [x] Create `services/quiz/` (quiz-queries.ts, quiz-types.ts)
- [x] Create `QuizPage`:
  - [x] Full-screen layout (shell hidden)
  - [x] [← Exit] button with confirmation dialog
  - [x] Progress bar (X / Y)
  - [x] Question display with radio button options
  - [x] Answer submission → highlight correct/incorrect + show explanation + source quote
  - [x] [Explain] button on wrong answers (skeleton loading → cached deep explanation)
  - [x] Prev/Next navigation
  - [x] ~~Segmented control: Doc / Quiz toggle~~ (dropped — source quote in answer feedback + link to original is sufficient)
  - [x] ~~Doc view~~ (dropped — article markdown rendering unreliable, users open source URL instead)
  - [x] [Source] button: open URL in new tab
  - [x] [Fullscreen] toggle
  - [x] Keyboard shortcuts (1-4, arrows, S, F, Esc, Enter, ?)
  - [x] [?] keyboard shortcut overlay
  - [x] Quiz complete screen (score, per-article breakdown)
- [x] Create `QuizReviewPage` (read-only quiz view, all answers visible)
- [x] Create `useKeyboardShortcut` hook
- [x] ~~Update `CollectionPage` progress pie~~ (deferred to Phase 4 — depends on quiz history data)

**Deliverable:** Full quiz flow: start → answer → explain → complete → review. Keyboard shortcuts work. Progress pie reflects score history.

---

## Phase 4 — Quiz History + Dashboard Stats

**Goal:** Users can view past quiz attempts and see progress on the dashboard.

### Backend
- [x] History module: list completed attempts grouped by collection
- [x] History module: dashboard stats (quizzes taken, avg score, collection count)
- [ ] ~~History module: score trend data (for sparkline)~~ — removed, no chart

### Frontend
- [x] Create `services/history/` (history-queries.ts, history-types.ts)
- [x] Create `HistoryPage`:
  - [x] Attempts grouped by collection (expandable sections)
  - [x] Each entry: score %, date, [Review] button
  - [x] Filter dropdown by collection
  - [x] Empty state (authenticated vs guest)
- [x] Update collection page empty state with stats cards:
  - [x] Progress stat cards (quizzes taken, avg score, collection count)

**Deliverable:** Users see quiz history with trend visualization. Collection overview shows real progress stats.

---

## Phase 5 — Import + Templates

**Goal:** Users can bulk-import URLs and quick-start from templates.

### Backend
- [x] Collection URLs module: bulk import endpoint (`POST /collections/:id/urls/import`)
- [x] Templates module: list templates (public) (`GET /templates`)
- [x] Templates module: clone template into user's project (`POST /templates/:id/clone`)
- [ ] Seed template data (admin-curated collections with pre-generated quizzes)

### Frontend
- [x] Create `ImportDialog` component:
  - [x] Radio: new collection (name input) / existing collection (picker dropdown)
  - [x] Textarea for pasting links
  - [x] Drag-and-drop zone (files + text)
  - [x] Cancel / Import buttons
- [x] Create `services/templates/` (template-queries.ts, template-types.ts)
- [x] Template cards on project overview (name, article count, question count)
- [x] [Use Template] button → clone mutation → navigate to collection
- [x] Wire [Import] button in sidebar to `ImportDialog`

**Deliverable:** Users can bulk-import URLs from clipboard/files. Project overview shows templates for quick start.

---

## Phase 6 — Notifications

**Goal:** Users get notified when quizzes are ready or generation fails.

### Backend
- [x] DB migration: `notifications` table (already existed from Phase 0)
- [x] Notifications module: list notifications (`GET /notifications`)
- [x] Notifications module: mark read — single (`POST /notifications/:id/mark-read`) + all (`POST /notifications/mark-read`)
- [x] Create notifications on: quiz ready, generation failed (triggered in generate-quiz-job after collection completion)
- [x] Emit `notification_created` SSE event via event bus

### Frontend
- [x] Create `services/notifications/` (notification-queries.ts, notification-types.ts)
- [x] Create `NotificationDropdown` component (desktop):
  - [x] Grouped by time (Today, Earlier)
  - [x] Unread dot indicator
  - [x] Mark all as read
  - [x] Click → navigate to linked collection/quiz
- [ ] Create `NotificationOverlay` component (mobile: full-screen) — deferred
- [x] Badge on bell icon in app rail (unread count with 9+ cap)
- [x] SSE `notification_created` → invalidate notifications query + show toast

**Deliverable:** Bell icon shows unread count. Notifications link to relevant content. Real-time push via SSE.

---

## Phase 7 — Onboarding

**Goal:** New users are guided to their first quiz.

### Backend
- [x] Onboarding module: get status (`GET /onboarding/status` — computed from user data)
- [x] Onboarding module: dismiss checklist (`POST /onboarding/dismiss`)
- [x] Mark `hasReviewed` when user views quiz review page

### Frontend
- [x] Create `services/onboarding/` (onboarding-queries.ts, onboarding-types.ts)
- [x] Create `OnboardingPage` (2-step flow):
  - [x] Step 1: Welcome with user greeting
  - [x] Step 2: Create first collection (name input → navigates to collection)
  - [x] Skip button on all steps
- [x] Onboarding checklist card on project overview:
  - [x] Computed steps (create collection, take quiz, review results)
  - [x] Dismiss button (X)
  - [x] Completed steps shown with strikethrough
- [x] Redirect to `/onboarding` on first login (non-guest, not dismissed, not all completed)
- [x] Skip onboarding for guests (redirect logic checks `isGuest`)

**Deliverable:** New users go through guided onboarding. Project overview shows progress checklist until completed or dismissed.

---

## Phase 8 — Offline Quiz Resilience + Server-Side Session Persistence

**Goal:** Quiz-taking survives connectivity loss and supports cross-device resume.

### Backend
- [x] Quiz module: sync answers endpoint (`PATCH /quiz-attempts/:id/sync`)
- [x] Quiz module: get current in-progress attempt (`GET /collections/:id/quiz/current`)
- [x] Quiz module: `startQuiz` abandons existing in-progress attempts before creating new one
- [x] Add `abandoned` status to quiz attempts

### Frontend
- [x] Create `useLocalQuizSync` hook (offline answer buffer + auto-sync on reconnect)
- [x] Update `QuizPage`: offline answer submission buffered in localStorage
- [x] Update `QuizPage`: [Explain] shows "offline" message when disconnected
- [ ] ~~Update `QuizPage`: Doc toggle shows "unavailable offline" when markdown not loaded~~ (dropped — Doc view was dropped in Phase 3)
- [x] Offline banner in AppShell: "You're offline — some data may be outdated"
- [x] Toast on reconnect: "Back online — progress synced"
- [x] Resume quiz dialog: on "Start Quiz", check for existing session, offer Continue/Start Over
- [x] Server-side session restore: `?resume=true` loads attempt from server, not localStorage
- [x] localStorage reduced to offline-only write buffer (no attempt/progress storage)

**Deliverable:** Users can finish a quiz during connectivity loss. Answers sync automatically when back online. In-progress quizzes persist on server and can be resumed across devices.

---

## ~~Phase 9 — Chat~~ (removed from MVP)

---

## Phase 9 — AI Docs Discovery

**Goal:** User pastes a documentation root URL, an AI agent discovers all pages in that documentation and populates the collection.

### How It Works

The agent receives a seed URL (e.g. `https://docs.anthropic.com/en/docs/build-with-claude/tool-use`). It uses web search scoped to the same site to discover all documentation pages — not random articles from other domains. The user reviews the discovered list and selects which pages to import.

### Backend
- [ ] Search API integration (Tavily or similar — supports `site:` scoping)
- [ ] AI agent endpoint: `POST /collections/:id/discover` (accepts `{ url: string }`)
- [ ] Agent logic using AI SDK:
  - Extract the site's base docs path from the seed URL
  - Use web search tool with site-scoped queries to find all pages under that path
  - Optionally fetch the seed page to find sitemap/index links as a starting point
  - Return deduplicated list of `{ url, title, description }[]`
- [ ] Rate limiting / cost guard (cap search tool calls per discovery run)

### Frontend
- [ ] "Discover docs" button on collection page (next to URL input)
- [ ] Discovery dialog:
  - [ ] URL input for the seed page
  - [ ] Loading state while agent runs (streaming progress: "Found X pages...")
  - [ ] Results list with checkboxes (select all / deselect)
  - [ ] Title + URL preview for each discovered page
  - [ ] "Add Selected" button → bulk import into collection
- [ ] Wire into existing bulk import pipeline (reuse `POST /collections/:id/urls/import`)

### Agent Strategy

```
System: You are a documentation site crawler. Given a starting URL from a
documentation site, find ALL pages that belong to this documentation.

Rules:
- Only return URLs from the same documentation site (same domain + docs path prefix)
- Use web search with site-scoped queries (e.g. site:docs.example.com/api)
- Start by searching for the site's index/table of contents
- Then search for subsections and individual pages
- Do NOT return URLs from other domains or unrelated blog posts
- Return every documentation page you can find — be thorough
```

**Deliverable:** User pastes one docs URL, AI discovers all pages in that documentation, user picks which to import. Entire docs site becomes a quiz collection in seconds.

---

## Phase 10 — Guest Mode Polish

**Goal:** Seamless guest experience with sign-up conversion.

### Backend
- [ ] Guest cleanup cron job (delete inactive guests > 30 days)
- [ ] Ensure guest → account migration preserves all data

### Frontend
- [ ] Hide project dropdown for guests
- [ ] Hide notification bell for guests
- [ ] History page: guest CTA ("Sign up to track your progress")
- [ ] Sign-up banner (persistent, dismissible per session)
- [ ] Post-migration: skip onboarding, show dashboard with checklist reflecting completed steps

**Deliverable:** Guests use the app fully, see conversion prompts at the right moments, and lose nothing on sign-up.

---

## Phase 11 — BullMQ + Redis Job Queue

**Goal:** Replace the in-process job queue with BullMQ + Redis for durability, concurrency control, and crash resilience.

### Backend
- [ ] Install `bullmq` and `ioredis` dependencies
- [ ] Redis connection config (`services/redis.ts`) — read `REDIS_URL` from env
- [ ] Create BullMQ queue definitions (`services/queue/queues.ts`):
  - [ ] `fetch-article` queue (Jina Reader fetch)
  - [ ] `generate-quiz` queue (Claude API generation)
  - [ ] `check-collection-completion` queue (status derivation + notifications)
- [ ] Create BullMQ workers (`services/queue/workers/`):
  - [ ] `fetch-article.worker.ts` — migrate existing Jina fetch logic from job-queue.ts
  - [ ] `generate-quiz.worker.ts` — migrate existing Claude generation logic
  - [ ] `check-completion.worker.ts` — migrate collection completion check + notification creation
- [ ] Configure retry strategies: 3 retries with exponential backoff per job type
- [ ] Configure concurrency: parallel across users, sequential per-user URL processing
- [ ] Wire `add-url`, `import-urls`, `retry-generation`, `regenerate-all` to enqueue BullMQ jobs instead of in-process queue
- [ ] Preserve SSE event emission from workers (`url_status_changed`, `collection_status_changed`)
- [ ] Remove old in-process job queue (`services/job-queue.ts`)
- [ ] Add BullMQ dashboard route (Bull Board) behind admin auth for job monitoring
- [ ] Graceful shutdown: drain queues on SIGTERM
- [ ] Add `REDIS_URL` to env config and `.env.example`

### Infrastructure
- [ ] Provision Redis instance (Upstash via Vercel Marketplace or self-hosted)
- [ ] Add `REDIS_URL` environment variable to Vercel project

**Deliverable:** Quiz generation pipeline survives server restarts, supports concurrent processing with per-user ordering, and has visibility into job status via Bull Board. No user-facing changes — same SSE events, same API contracts.

---

## Phase Summary

| Phase | Feature | Backend | Frontend | Depends On |
|---|---|---|---|---|
| 0 | Foundation | DB + projects + shell infra | App shell + layouts | — |
| 1 | Collections CRUD | Collections API | Sidebar + collection page | 0 |
| 2 | URLs + Generation | URLs API + Jina + Claude + SSE | URL management + real-time | 1 |
| 3 | Quiz Taking | Quiz API + deep explain | Quiz view + review + shortcuts | 2 |
| 4 | History + Dashboard | History API + stats | History page + dashboard stats | 3 |
| 5 | Import + Templates | Import API + templates | Import dialog + template cards | 1 |
| 6 | Notifications | Notifications API + SSE events | Bell + dropdown + overlay | 2 |
| 7 | Onboarding | Onboarding API | Onboarding flow + checklist | 4 |
| 8 | Offline Resilience | Sync endpoint | localStorage + offline UX | 3 |
| 9 | AI Docs Discovery | AI agent + search API | Discovery dialog + bulk import | 2, 5 |
| 10 | Guest Polish | Cleanup cron + migration | Guest UX restrictions + banner | 7 |
| 11 | BullMQ + Redis Queue | BullMQ workers + Redis | Bull Board (admin) | 2 |

### Parallel Tracks

Phases 5, 6, 8, 9, 11 can run in parallel once their dependencies are met:

```
Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 7 → Phase 10
                         ↓         ↓
                     Phase 5    Phase 8
                     Phase 6    Phase 9 (needs 5)
                     Phase 11
```

### Critical Path

**0 → 1 → 2 → 3** is the critical path. Everything else branches off after phase 2 or 3. Get to "user can take a quiz" as fast as possible — that's the core value.
