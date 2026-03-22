# UI Spec — Article Quiz (Lean MVP)

## Overview

A tool to create playlists of URLs, generate AI-powered quizzes from their content, and take those quizzes. Uses a tree navigation sidebar (Postman-style) for organization and a chat interface for playlist creation.

---

## Layout

```
┌─────────────────────────────────────────────────────┐
│ Header                              [Avatar] [Logout]│
├──────────────┬──────────────────────────────────────┤
│              │                                      │
│   Sidebar    │           Main Content               │
│   (tree)     │                                      │
│              │                                      │
│              │                                      │
│              │                                      │
│              │                                      │
│              │                                      │
└──────────────┴──────────────────────────────────────┘
```

- Sidebar: collapsible, tree navigation
- Main content: changes based on selection
- Header: already exists (user avatar, settings, logout)

---

## Sidebar — Tree Navigation

Postman-style collapsible tree. Two root sections:

```
📚 Playlists
  ├── 📁 React Fundamentals
  │     ├── 🔗 react.dev/learn
  │     ├── 🔗 overreacted.io/a-complete-guide-to-useeffect
  │     └── 🔗 kentcdodds.com/blog/...
  ├── 📁 System Design
  │     ├── 🔗 martinfowler.com/...
  │     └── 🔗 ...
  └── [+ New Playlist]

💬 Chat
```

### Interactions

| Action | Behavior |
|---|---|
| Click playlist | Opens playlist detail view in main content |
| Click URL item | Opens URL detail view (article content + quiz) |
| Click [+ New Playlist] | Creates new empty playlist, focuses name input |
| Right-click playlist | Context menu: Rename, Delete |
| Right-click URL | Context menu: Remove from playlist |
| Drag URL | Reorder within playlist |
| Click Chat | Opens chat view in main content |

---

## Views

### 1. Playlist Detail View

Shown when a playlist is selected in the sidebar.

```
┌──────────────────────────────────────┐
│ [Playlist Name]            [✏️] [🗑️] │
│ 3 articles · 2 quizzes generated     │
│──────────────────────────────────────│
│                                      │
│ Add URL: [https://...         ] [Add]│
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ 🔗 react.dev/learn               │ │
│ │ ✅ Quiz generated · 5 questions  │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ 🔗 overreacted.io/...            │ │
│ │ ⏳ Processing...                  │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ 🔗 kentcdodds.com/...            │ │
│ │ ⬜ Not generated                  │ │
│ └──────────────────────────────────┘ │
│                                      │
│ [▶ Start Quiz]  [🔄 Regenerate All] │
│                                      │
└──────────────────────────────────────┘
```

**Fields:**
- Playlist name (editable inline)
- Questions per article setting (default 5)
- URL input + Add button
- List of URLs with status (processing / generated / error)
- Start Quiz button (disabled until at least 1 quiz generated)
- Regenerate All button

**URL statuses:**
- `processing` — Jina fetch + Claude generation in progress (auto-starts on add)
- `generated` — quiz ready, shows question count
- `error` — failed to fetch or generate

> URLs auto-generate on add — no manual "Generate" step needed.

---

### 2. URL Detail View

Shown when a URL item is clicked in the sidebar.

```
┌──────────────────────────────────────┐
│ ← Back to playlist                   │
│                                      │
│ 🔗 react.dev/learn                   │
│ Added 2 days ago                     │
│──────────────────────────────────────│
│                                      │
│ [Article] [Quiz]                     │ ← Tab switcher
│                                      │
│ ┌──────────────────────────────────┐ │
│ │                                  │ │
│ │  (Article markdown rendered      │ │
│ │   OR quiz questions)             │ │
│ │                                  │ │
│ └──────────────────────────────────┘ │
│                                      │
│ [🔄 Regenerate Quiz]                 │
│                                      │
└──────────────────────────────────────┘
```

**Tabs:**
- **Article** — rendered markdown from Jina reader
- **Quiz** — quiz questions for this single URL

---

### 3. Quiz View

Full-screen quiz experience. Entered from "Start Quiz" on a playlist.

```
┌──────────────────────────────────────┐
│ React Fundamentals Quiz    3 / 15    │
│ ━━━━━━━━━━━━░░░░░░░░░░░░░░░░░░░░░░ │
│──────────────────────────────────────│
│                                      │
│ What is the primary purpose of       │
│ useEffect in React?                  │
│                                      │
│ ○ To manage component state          │
│ ○ To synchronize with external       │
│   systems                            │
│ ○ To render JSX                      │
│ ○ To create new components           │
│                                      │
│                          [Next →]    │
│                                      │
└──────────────────────────────────────┘
```

**After answering:**
- Highlight correct/incorrect
- Show brief explanation (AI-generated)
- On wrong answer: [Explain] button — gives deeper AI explanation citing the exact article passage
- Next button advances

**Quiz complete screen:**
```
┌──────────────────────────────────────┐
│ 🎉 Quiz Complete!                    │
│                                      │
│ Score: 12 / 15 (80%)                 │
│                                      │
│ ✅ react.dev/learn — 4/5             │
│ ✅ overreacted.io/... — 5/5          │
│ ❌ kentcdodds.com/... — 3/5          │
│                                      │
│ [Review Answers]  [Back to Playlist] │
│                                      │
└──────────────────────────────────────┘
```

---

### 4. Chat View

Conversational interface to create/manage playlists.

```
┌──────────────────────────────────────┐
│ 💬 Chat                              │
│──────────────────────────────────────│
│                                      │
│ 🤖 Hi! I can help you create        │
│    playlists. Try:                   │
│    • "Create a playlist about React  │
│      hooks"                          │
│    • "Find articles about system     │
│      design"                         │
│                                      │
│ 👤 Create a playlist about React     │
│    hooks with 5 articles             │
│                                      │
│ 🤖 I created "React Hooks" with     │
│    5 articles:                       │
│    1. react.dev/learn/...            │
│    2. ...                            │
│    [View Playlist]                   │
│                                      │
│──────────────────────────────────────│
│ [Type a message...           ] [Send]│
└──────────────────────────────────────┘
```

**Capabilities (lean):**
- Create playlist with a topic (AI suggests URLs)
- Add URLs to existing playlist
- Basic conversation context

---

## Data Model (UI perspective)

```typescript
interface Playlist {
  id: string;
  name: string;
  questionsPerArticle: number; // default 5
  createdAt: string;
  urls: PlaylistUrl[];
}

interface PlaylistUrl {
  id: string;
  url: string;
  title: string | null;       // extracted from article
  status: 'processing' | 'generated' | 'error';
  articleMarkdown: string | null;
  quiz: Quiz | null;
}

interface Quiz {
  id: string;
  questions: Question[];
  generatedAt: string;
}

interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceUrl: string;         // which URL this question came from
}

interface QuizAttempt {
  id: string;
  playlistId: string;
  score: number;
  total: number;
  answers: { questionId: string; selectedIndex: number }[];
  completedAt: string;
}
```

---

## Route Structure

| Route | View |
|---|---|
| `/` | Dashboard (progress stats + playlist templates) |
| `/playlists/:id` | Playlist detail |
| `/playlists/:id/urls/:urlId` | URL detail (article + quiz tabs) |
| `/playlists/:id/quiz` | Take quiz for playlist |
| `/playlists/:id/quiz/results/:attemptId` | Quiz results |
| `/chat` | Chat view |
| `/login` | Login |
| `/register` | Register |
| `/settings` | Settings |

---

## Dashboard View (`/`)

Shows progress stats and playlist templates for quick start.

```
┌──────────────────────────────────────┐
│ Welcome, John                        │
│──────────────────────────────────────│
│                                      │
│ ┌──────────┐ ┌──────────┐ ┌────────┐│
│ │ 12       │ │ 78%      │ │ 3      ││
│ │ Quizzes  │ │ Avg      │ │ Play-  ││
│ │ taken    │ │ score    │ │ lists  ││
│ └──────────┘ └──────────┘ └────────┘│
│                                      │
│ Quick Start — Playlist Templates     │
│                                      │
│ ┌────────────────┐ ┌────────────────┐│
│ │ React          │ │ System Design  ││
│ │ Fundamentals   │ │ Basics         ││
│ │ 5 articles     │ │ 4 articles     ││
│ │ [Use Template] │ │ [Use Template] ││
│ └────────────────┘ └────────────────┘│
│ ┌────────────────┐ ┌────────────────┐│
│ │ CSS Modern     │ │ TypeScript     ││
│ │ Layout         │ │ Deep Dive      ││
│ │ 4 articles     │ │ 6 articles     ││
│ │ [Use Template] │ │ [Use Template] ││
│ └────────────────┘ └────────────────┘│
│                                      │
│ [+ New Playlist]  [💬 Create w/ Chat]│
│                                      │
└──────────────────────────────────────┘
```

**Progress stats:** Quizzes taken, average score, playlist count. Simple counters, no charts.

**Playlist templates:** Pre-built playlists with curated URLs for common topics. "Use Template" clones into user's playlists and auto-generates quizzes.

---

## Empty States

**No playlists yet:**
```
Create your first playlist to get started.
[+ New Playlist]  or  [💬 Create with Chat]
```

**Playlist with no URLs:**
```
Add URLs to generate quizzes.
[https://...                    ] [Add]
```

**No quiz generated:**
```
Generate quizzes from your articles.
[Generate All Quizzes]
```

---

## Loading & Processing States

| State | UI |
|---|---|
| Fetching article (Jina) | Spinner on URL item + "Fetching article..." |
| Generating quiz (Claude) | Spinner on URL item + "Generating quiz..." |
| Taking quiz | Disabled options after selection, brief delay before showing result |
| Chat thinking | Typing indicator dots |

---

## MVP Scope

### In scope
- CRUD playlists
- Add/remove URLs to playlists
- Auto-generate quiz on URL add (Jina fetch + Claude generation)
- Configurable questions-per-article per playlist
- Take quiz, see score
- "Explain" button on wrong answers (deeper AI explanation)
- Dashboard with progress stats (quizzes taken, avg score, playlist count)
- Playlist templates (pre-built playlists for common topics)
- Tree sidebar navigation
- Chat to create playlists
- Guest mode (existing)
- Auth (email/password, existing)

### Out of scope (future)
- Spaced repetition
- Sharing / collaborative playlists
- Browser extension
- Quiz modes (speed round, review mode)
- RSS feed integration
- Export quiz as PDF
- Mobile-optimized layout
