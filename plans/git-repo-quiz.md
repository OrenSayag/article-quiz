# Git Repo Quiz -- Architecture Plan

## Context

Users currently paste article URLs to generate quizzes. This feature adds support for **public GitHub repositories** as a quiz source. The app analyzes a repo's structure, decomposes it into logical modules, and generates code-comprehension quizzes per module -- giving users an interactive way to learn and retain knowledge about a codebase.

---

## UX Flow

### 1. Collection Source Type (at creation)

The **"Create Collection" modal** gets a source type selector: **"Articles"** (default) or **"Repository"**. Once created, the source type is fixed -- you can't mix articles and repo modules in the same collection. The collection page renders different content based on `sourceType`.

For repo collections, the collection page shows:
- A GitHub URL input (instead of the article URL input)
- An "Analyze" button
- GitHub API auth uses a server-side token (`GITHUB_TOKEN` env var) -- no user-facing token input

### 2. Repo Analysis Flow

```
Paste GitHub URL --> "Analyze" button --> Progress indicator (SSE)
  --> "Fetching repository structure..."
  --> "Analyzing code architecture..."  (Claude decomposes into modules)
  --> "Loading source files..."
  --> Module Review screen
```

### 3. Module Review (Before Quiz Generation)

After analysis, the collection page shows a **module breakdown** that users can curate:
- Ordered list of modules (drag-to-reorder with existing `@dnd-kit`)
- Each module card shows: name, description, file count badge
- Expandable file list per module (GitHub permalink per file)
- Remove button to exclude modules
- "Generate Quizzes" button kicks off quiz generation for all remaining modules

### 4. Quiz Generation

Each module enters the existing `collectionUrl` pipeline as a unit of work. The URL list shows modules with their status (processing -> generating -> generated). Same real-time SSE updates. Same difficulty/questions-per-module settings at collection level.

### 5. Quiz-Taking: Source Code Accordion

When taking a repo quiz, each question's feedback section shows:
- **Source quote** rendered as a code block with syntax highlighting (`<pre>`), including **file path and line number** (e.g. `src/auth/middleware.ts:23-45`)
- **"Source Code" accordion** (replaces the simple "Source" link) -- expands to reveal the module's source file list as clickable GitHub permalinks
- User can read the source files before moving to the next question

### 6. Quiz Review

Same as current review page, but with code blocks for source quotes and the source files accordion.

---

## Data Model

### New Table: `repos`

```sql
CREATE TABLE repos (
  id              TEXT PRIMARY KEY,
  github_url      TEXT NOT NULL,          -- "https://github.com/owner/repo"
  owner           TEXT NOT NULL,
  name            TEXT NOT NULL,
  default_branch  TEXT NOT NULL,
  commit_sha      TEXT NOT NULL,          -- pinned for reproducibility
  tree_json       JSONB NOT NULL,         -- cached GitHub tree response
  readme_markdown TEXT,
  analyzed_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(owner, name, commit_sha)
);
```

### New Table: `repo_modules`

```sql
CREATE TABLE repo_modules (
  id                TEXT PRIMARY KEY,
  repo_id           TEXT NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
  collection_url_id TEXT REFERENCES collection_urls(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  description       TEXT NOT NULL,
  source_files      JSONB NOT NULL,       -- [{path, githubUrl, lineStart?, lineEnd?}]
  sort_order        INTEGER NOT NULL,
  content_markdown  TEXT                  -- concatenated source code for generation
);
CREATE INDEX repo_modules_repo_id_idx ON repo_modules(repo_id);
```

### Modifications to Existing Tables

**`collections`** -- add columns:
- `source_type TEXT NOT NULL DEFAULT 'article'` -- `'article'` | `'repo'`
- `repo_id TEXT REFERENCES repos(id)` -- nullable, set when sourceType = 'repo'

**`collection_urls`** -- add column:
- `repo_module_id TEXT REFERENCES repo_modules(id)` -- nullable, links module for source file display

**`questions`** -- no changes needed. `sourceQuote` stores code snippets, `sourceUrl` stores GitHub permalinks. The module's full source file list is accessed via `repoModuleId` join.

### Why This Model Works

A repo module maps 1:1 to a `collectionUrl`. The entire downstream pipeline (status lifecycle, quiz cache, quiz attempts, scoring, review) works unchanged. Cache key is `(urlHash, questionsPerArticle, difficulty)` where URL is a synthetic `github://owner/repo@sha/module-slug`.

---

## API Endpoints

### New Routes (under `/collections/:collectionId/repo`)

**Auth**: Guests are NOT allowed. All repo endpoints require a signed-up user (reject `isGuest` users with 403).

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/repo/analyze` | Accept GitHub URL, start analysis job |
| `GET` | `/repo/modules` | Get module breakdown for review |
| `PUT` | `/repo/modules/reorder` | Reorder modules |
| `DELETE` | `/repo/modules/:moduleId` | Exclude a module |
| `POST` | `/repo/generate` | Create collectionUrls + queue quiz generation jobs |

### `POST /repo/analyze`

```json
{ "repoUrl": "https://github.com/owner/repo" }
```
Returns `202 { repoId, status: "analyzing" }`. Progress via SSE.

### `POST /repo/generate`

```json
{ "moduleIds": ["...", "..."] }  // optional, defaults to all
```
Creates `collectionUrl` entries per module, queues jobs on existing quiz-generation queue.

### Existing Endpoint Modifications

- **`POST /collections`** -- accept `sourceType` field (default `'article'`)
- **`GET /collections/:collectionId/urls`** -- include `repoModuleId` and `sourceFiles` when present
- **`questionsSnapshot`** in quiz attempts -- include `sourceFiles` array per question for the accordion

---

## Service Layer

### New: `github-client.ts`

```
services/github-client.ts
  - parseGithubUrl(url) -> { owner, repo }
  - getRepoMetadata(owner, repo) -> { defaultBranch, commitSha }
  - getRepoTree(owner, repo, sha) -> TreeEntry[]
  - getFileContent(owner, repo, path, sha) -> string
  - buildPermalink(owner, repo, sha, path, lineStart?, lineEnd?) -> string
```

Uses server-side `GITHUB_TOKEN` for all requests (5000 req/hr). Track `X-RateLimit-Remaining` from response headers.

### New: `code-flow-extractor.ts` (No LLM -- Pure String Parsing)

Extracts import graphs, exports, and call sites from fetched source files. This is the key cost-saving measure -- instead of sending raw file contents to Claude, we build a structured flow map.

**Language extractor registry:**

```typescript
interface LanguageExtractor {
  extractImports(content: string): ImportEntry[];    // { source: './bar', names: ['foo'] }
  extractExports(content: string): ExportEntry[];    // { name: 'foo', signature: '(x: string): Result', line: 42 }
  extractFunctionDefs(content: string): FuncDef[];   // { name, params, returnType, line, endLine }
}

const extractors: Record<string, LanguageExtractor> = {
  typescript: tsExtractor,   // covers .ts, .tsx, .js, .jsx
  python: pythonExtractor,   // .py
  go: goExtractor,           // .go
  rust: rustExtractor,       // .rs
  java: javaExtractor,       // .java
  c: cExtractor,             // .c, .h, .cpp, .hpp
};

function getExtractor(filePath: string): LanguageExtractor | null {
  const ext = path.extname(filePath);
  return extractors[extMap[ext]] ?? null;
}
```

**Supported languages at launch**: JS/TS, Python, Go, Rust, Java, C/C++ (~50-80 lines of regex per language).

**Unsupported languages**: Files are listed by path in the module but NO content is fetched or sent to the LLM. Claude can still reference them by name/location. No fallback to raw content (too costly and ineffective).

**Language coverage check**: After tree filtering, calculate % of source files with a supported extractor. If <50%, warn user: "This repository primarily uses [language] which isn't fully supported yet. Quiz quality may be limited." Let them proceed or bail -- don't hard block.

**Output per module** -- a compact flow map:

```
## Module: Authentication System

### File Structure & Flow
auth/middleware.ts -> imports: auth/session.ts, db/users.ts
  exports: withAuth(handler) -> called by: api/profile.ts:14, api/admin.ts:8
auth/session.ts -> imports: db/redis.ts, auth/jwt.ts
  exports: createSession(user), validateSession(token) -> called by: auth/middleware.ts:23

### Key Code Snippets
[3-5 targeted snippets: entry point, core logic, critical branching -- selected by heuristic]
```

**Snippet selection heuristic**: For each module, pick the top 3-5 code snippets by:
1. Entry point function (most imported/called export)
2. Largest function body (likely core logic)
3. Functions with most outbound calls (orchestrators)
4. Each snippet is the function body only, max ~50 lines, with file path + line range

### New: `repo-analyzer.ts`

Orchestrates the full analysis pipeline:

```
Phase 1 — Tree + Decomposition (1 Claude call)
  1. Fetch repo tree via GitHub API (single recursive call)
  2. Filter tree (remove junk)
  3. Check language coverage (warn if <50% supported)
  4. Send filtered tree paths + README to Claude
  5. Claude returns modules in dependency/chronological order
     (max 15 files per module, max 20 modules)

Phase 2 — Content Fetch + Flow Extraction (0 Claude calls)
  6. Fetch source files for all modules via GitHub API
  7. Run code-flow-extractor on each file (pure regex, no LLM)
  8. Build import graph, export surface, call sites per module
  9. Select key code snippets per module (heuristic, no LLM)
  10. Store flow map + snippets as contentMarkdown in repo_modules
```

**Cost**: 1 Claude call for decomposition. The flow extraction + snippet selection is free. Quiz generation (Phase 3) gets a compact ~2-5KB prompt per module instead of 30KB+ of raw code.

### New: `repo-queue.ts`

Separate BullMQ queue for repo analysis jobs:
- Concurrency: 2 (analysis is heavier than quiz generation)
- Timeout: 3 minutes
- Same retry pattern (3 attempts, exponential backoff)

### Modified: `claude-client.ts`

Add two new functions:
1. **`decomposeRepoModules(tree, readme)`** -- returns module JSON from Claude
2. **`generateCodeQuizQuestions(flowMap, snippets, questionsPerArticle, difficulty)`** -- code-specific prompt

Code quiz prompt receives the flow map + snippets (NOT raw files). This enables questions about:
- Data flow: "When a user hits `/api/profile`, what validates their session?"
- Architecture: "Why does `middleware.ts` import from `session.ts` rather than calling the DB directly?"
- Comprehension: "What would happen if `validateSession()` returned null?"
- `sourceQuote` = code snippet with **file path and line number** (e.g. `src/auth/middleware.ts:23-45`)

### Modified: `generate-quiz-job.ts`

Add branch: when `collectionUrl.repoModuleId` is set:
- Skip Jina Reader fetch -- read `contentMarkdown` (flow map + snippets) from `repo_modules`
- Call `generateCodeQuizQuestions()` instead of `generateQuizQuestions()`
- Status lifecycle: `processing -> generating -> generated` (no "fetching" step needed)

### Modified: `event-bus.ts`

Add `repoAnalysisProgress` event:
```typescript
interface RepoAnalysisProgressEvent {
  userId: string; collectionId: string; repoId: string;
  stage: 'fetching_tree' | 'analyzing_structure' | 'fetching_files' | 'extracting_flow' | 'complete' | 'error';
  moduleCount?: number; languageCoverage?: number; errorMessage?: string;
}
```

### Modified: `config.ts`

Add `GITHUB_TOKEN: str({ default: '' })` -- server-side token for GitHub API (5000 req/hr).

---

## Chunking & Cost Strategy

### Tree Filtering (before analysis)

Remove:
- `node_modules/`, `vendor/`, `.git/`, `dist/`, `build/`, `__pycache__/`
- Binary extensions: `.png`, `.jpg`, `.gif`, `.ico`, `.woff`, `.ttf`, `.pdf`, `.zip`
- Lock files: `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`
- Generated: `*.min.js`, `*.bundle.js`, `*.map`

### Size Limits

| Limit | Value | Rationale |
|-------|-------|-----------|
| Max files after filtering | 5,000 | Tree paths still fit in Claude context |
| Max modules | 20 | Manageable quiz scope |
| Max files per module | 15 | Keeps quiz focused |
| Max snippet lines per function | ~50 | Just the function body, not whole file |
| Max snippets per module | 3-5 | Entry point + core logic + orchestrator |

### Two-Pass Cost Breakdown

| Step | Claude calls | GitHub API calls | Data sent to LLM |
|------|-------------|-----------------|-------------------|
| Module decomposition | 1 | 3 (metadata + tree + README) | Tree paths + README (~5-20KB) |
| Flow extraction | 0 | ~50 (file contents) | N/A (pure regex) |
| Quiz generation (per module) | 1 | 0 | Flow map + snippets (~2-5KB) |
| **Total for 10-module repo** | **11** | **~53** | **~30-70KB** |

Compare to naive approach: 10 modules x 50KB raw content = **500KB+ to LLM**. The two-pass approach is **~7-15x cheaper**.

### Language Support

**Shipped at launch** (each ~50-80 lines of regex):

| Language | Extensions | Import pattern | Export/function pattern |
|----------|-----------|----------------|----------------------|
| JS/TS | `.js .jsx .ts .tsx` | `import/require` | `export function/class/const` |
| Python | `.py` | `from X import Y` / `import X` | `def` / `class` |
| Go | `.go` | `import "pkg"` | `func Foo()` (uppercase = public) |
| Rust | `.rs` | `use crate::X` / `mod X` | `pub fn` / `pub struct` |
| Java | `.java` | `import pkg.Class` | `public class/method` |
| C/C++ | `.c .h .cpp .hpp` | `#include` | Function declarations in headers |

**Unsupported files**: Listed by path only, no content fetched, no raw fallback. Claude sees them in the module file list but doesn't get their content.

**Coverage warning**: If <50% of source files are in supported languages, show user a warning before proceeding.

---

## UI Components

### New Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `RepoAnalyzeInput` | `components/repo-analyze-input.tsx` | GitHub URL input + analyze button |
| `ModuleReview` | `components/module-review.tsx` | Module list with reorder/remove |
| `ModuleCard` | `components/module-card.tsx` | Single module with expandable files |
| `SourceFilesAccordion` | `components/source-files-accordion.tsx` | Expandable source file list in quiz |
| `AnalysisProgress` | `components/analysis-progress.tsx` | SSE-driven progress indicator |

### Modified Components

- **Create collection modal** -- add source type selector (`'article'` | `'repo'`)
- **`collection.tsx`** -- conditional rendering based on `sourceType`
- **Quiz page answer feedback** -- code block for `sourceQuote`, accordion for source files
- **Quiz review page** -- same treatment
- **`url-list-item.tsx`** -- folder icon + module name when `repoModuleId` is set

### New Service Layer

```
services/repo/
  repo-types.ts     -- Repo, Module, AnalysisProgress types
  repo-queries.ts   -- TanStack Query hooks (useAnalyzeRepo, useModules, useGenerateQuizzes)
```

---

## Error Handling

| Scenario | Response |
|----------|----------|
| Private repo (404) | "Repository not found or is private. Only public repos are supported." |
| Rate limited (403) | "GitHub API rate limit reached. Please try again later." |
| Low language coverage (<50%) | Warning: "This repo primarily uses [lang] which isn't fully supported. Quiz quality may be limited." |
| Empty repo | "This repository has no source files to analyze." |
| Too large (>5K files) | "Repository too large for analysis." |
| Claude decomposition fails | Retry once with simpler prompt, then error |
| File fetch 404 (deleted since tree fetch) | Skip file, note in module |
| Mixed source type | API rejects adding articles to repo collections and vice versa |

---

## What's Reused vs What's New

### Fully Reused (no changes)
- Quiz attempt lifecycle (start, submit answer, complete, review)
- Quiz cache (`quizzes` + `questions` tables, keyed by URL hash)
- BullMQ worker infrastructure and rate limiting
- SSE transport and client reconnection
- Auth middleware, project CRUD
- `@dnd-kit` drag-and-drop for module reordering
- shadcn/ui component library
- TanStack Query patterns

### Modified (small additions)
- `collections` table + create endpoint: `sourceType`, `repoId`
- `collectionUrls` table: `repoModuleId`
- `generate-quiz-job.ts`: branch for repo module content
- `claude-client.ts`: code-specific prompt + decomposition prompt
- `event-bus.ts` + SSE module: `repoAnalysisProgress` event
- `collection.tsx`: conditional rendering by source type
- Quiz pages: code blocks + source accordion
- `config.ts`: optional `GITHUB_TOKEN`

### Entirely New
- `repos` + `repo_modules` tables (schema + migration)
- `github-client.ts` service
- `code-flow-extractor.ts` service (regex-based, per-language extractors)
- `repo-analyzer.ts` service (orchestrates tree -> decomposition -> flow extraction)
- `repo-queue.ts` (BullMQ queue + worker)
- API module: `apps/api/src/modules/repo/`
- UI components: `RepoAnalyzeInput`, `ModuleReview`, `ModuleCard`, `SourceFilesAccordion`, `AnalysisProgress`
- UI service: `apps/ui/src/services/repo/`

---

## Implementation Phases

### Phase 1: Data Model + GitHub Client
- [ ] Migration: `repos`, `repo_modules` tables
- [ ] Migration: add `source_type`/`repo_id` to `collections`, `repo_module_id` to `collection_urls`
- [ ] Drizzle schema definitions + relations
- [ ] `github-client.ts` with tree/file fetching (uses server-side `GITHUB_TOKEN`)
- [ ] `GITHUB_TOKEN` in config.ts

### Phase 2: Flow Extraction + Repo Analysis Pipeline
- [ ] `code-flow-extractor.ts` -- language extractor registry (JS/TS, Python, Go, Rust, Java, C/C++)
- [ ] `repo-analyzer.ts` -- orchestrates: tree fetch -> Claude decomposition -> file fetch -> flow extraction -> snippet selection
- [ ] `repo-queue.ts` (BullMQ queue + worker)
- [ ] `repoAnalysisProgress` event on EventBus + SSE (including `extracting_flow` stage)
- [ ] API module: `modules/repo/` (analyze, modules, reorder, delete, generate)
- [ ] Language coverage check + user warning when <50% supported

### Phase 3: Quiz Generation Integration
- [ ] Modify `generate-quiz-job.ts` for repo modules (skip Jina, use flow map + snippets from contentMarkdown)
- [ ] Add `generateCodeQuizQuestions()` to `claude-client.ts` (receives flow map + snippets, NOT raw files)
- [ ] Wire generate endpoint -> collectionUrls -> existing queue

### Phase 4: UI
- [ ] Source type selector in create collection modal
- [ ] `RepoAnalyzeInput` + `AnalysisProgress` components
- [ ] `ModuleReview` + `ModuleCard` with drag-to-reorder
- [ ] Conditional rendering in `collection.tsx`
- [ ] Quiz page: code blocks + `SourceFilesAccordion`
- [ ] Quiz review page: same treatment
- [ ] Repo service layer (TanStack Query hooks)

---

## Critical Files

**API modifications:**
- `apps/api/src/db/schema.ts`
- `apps/api/src/services/generate-quiz-job.ts`
- `apps/api/src/services/claude-client.ts`
- `apps/api/src/services/event-bus.ts`
- `apps/api/src/config.ts`

**New API files:**
- `apps/api/src/services/github-client.ts`
- `apps/api/src/services/code-flow-extractor.ts`
- `apps/api/src/services/repo-analyzer.ts`
- `apps/api/src/services/repo-queue.ts`
- `apps/api/src/modules/repo/` (full module)

**UI modifications:**
- `apps/ui/src/pages/collection.tsx`
- `apps/ui/src/pages/quiz.tsx`
- `apps/ui/src/pages/quiz-review.tsx`

**New UI files:**
- `apps/ui/src/components/repo-analyze-input.tsx`
- `apps/ui/src/components/module-review.tsx`
- `apps/ui/src/components/module-card.tsx`
- `apps/ui/src/components/source-files-accordion.tsx`
- `apps/ui/src/components/analysis-progress.tsx`
- `apps/ui/src/services/repo/` (types + queries)

---

## Verification

1. **Unit test**: `github-client.ts` URL parsing + permalink building
2. **Integration test**: Analyze a small public repo (<20 files), verify modules are created
3. **E2E flow**: Paste repo URL -> see progress -> review modules -> generate quizzes -> take quiz -> verify source accordion works
4. **Edge cases**: Test with empty repo, large repo (>5K files), repo with no README
5. **Cache test**: Analyze same repo twice, verify second is instant (cached)
