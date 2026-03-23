# UI Spec — Article Quiz (Lean MVP)

## Overview

A tool to create collections of URLs within projects, generate AI-powered quizzes from their content, and take those quizzes. Uses a flat sidebar navigation for collection browsing and a top bar for global actions.

---

## Layout

```
┌─────────────────────────────────────────────────────┐
│ [Home] [Project v] ...        [Bell] [Chat] [Cog] [Avatar]│
├──────────────┬──────────────────────────────────────┤
│              │                                      │
│   Sidebar    │           Main Content               │
│   (flat nav) │                                      │
│              │                                      │
│              │                                      │
│              │                                      │
│              │                                      │
│              │                                      │
└──────────────┴──────────────────────────────────────┘
```

- **Top bar**: Home button (→ dashboard), project dropdown, notification bell, chat icon, settings cog, profile avatar
- **Sidebar**: Flat list of collections — no nesting, no collapsing
- **Main content**: Changes based on selection

---

## Top Bar

```
┌────────────────────────────────────────────────────────────┐
│ [Home]  [Project Name v]              [Bell] [Chat] [Cog] [Avatar] │
└────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---|---|
| Home button | Navigates to user dashboard |
| Project dropdown | Select/switch active project (project = workspace, contains collections) |
| Notification bell | Shows notifications (quiz completions, import status, etc.) |
| Chat icon | Opens chat view for AI-assisted collection creation |
| Settings cog | Opens settings page |
| Profile avatar | User menu (profile, logout) |

---

## Sidebar — Flat Navigation

Flat list of collections within the selected project. No nesting, no collapsing.

```
┌──────────────┐
│ [Search...  ]│
│ [+] [Import] │
│──────────────│
│ React Basics │
│ System Design│
│ CSS Layout   │
│ TypeScript   │
│ Node.js APIs │
└──────────────┘
```

### Elements

| Element | Behavior |
|---|---|
| Search input | Filters collections by name |
| [+] button | Creates new empty collection, focuses name input |
| [Import] button | Opens import dialog (Postman-style) |
| Collection link | Opens collection detail view in main content |

### Import Dialog

Postman-style dialog with a textarea. Supports:
- Pasting links (one per line or comma-separated)
- Dragging text/files into the textarea
- Creates a new collection from the imported links

### Collection Link Interactions

| Action | Behavior |
|---|---|
| Click | Opens collection detail in main content |
| Drag | Reorder collections (draggable) |
| Right-click | Context menu: Duplicate, Rename, Move |

---

## Views

### 1. Collection Detail View

Shown when a collection is selected in the sidebar.

```
┌──────────────────────────────────────┐
│ React Basics              [Edit] │
│──────────────────────────────────────│
│                                      │
│  ┌─────────┐   5 links              │
│  │Progress  │   23 questions         │
│  │  pie     │                        │
│  └─────────┘   Quiz: Ready           │
│                ━━━━━━━━━━━━━━━━━━━━  │
│                                      │
│  [Start Quiz]                        │
│                                      │
└──────────────────────────────────────┘
```

**Elements:**
- Collection name (title)
- Progress pie — visual indicator of quiz completion / scores
- Link count — number of URLs in the collection
- Question count — total generated questions
- Quiz generation status — progress bar or status label (generating / ready / error)
- [Start Quiz] button — disabled until quiz is generated
- [Edit] button — navigates to collection edit view to manage URLs

**Quiz generation statuses:**
- `generating` — Jina fetch + AI generation in progress (auto-starts on add)
- `ready` — all quizzes generated, shows question count
- `partial` — some URLs generated, some pending or failed
- `error` — generation failed

> URLs auto-generate on add — no manual "Generate" step needed.

---

### 2. Collection Edit View

Shown when [Edit] is clicked on a collection detail.

```
┌──────────────────────────────────────┐
│ ← Back                               │
│ [Collection Name              ] [Save]│
│──────────────────────────────────────│
│                                      │
│ Add URL: [https://...         ] [Add]│
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ react.dev/learn            [x]  │ │
│ │ Quiz: 5 questions               │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ overreacted.io/...         [x]  │ │
│ │ Generating...                    │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ kentcdodds.com/...         [x]  │ │
│ │ Error — retry?                   │ │
│ └──────────────────────────────────┘ │
│                                      │
│ [Regenerate All]                     │
│                                      │
└──────────────────────────────────────┘
```

**Elements:**
- Collection name (editable)
- URL input + Add button
- List of URLs with status and remove [x] button
- Regenerate All button
- Questions per article setting (default 5)

---

### 3. Quiz View

Full-screen quiz experience. Entered from "Start Quiz" on a collection.

```
┌──────────────────────────────────────────────────────┐
│ React Basics Quiz                                     │
│ ━━━━━━━━━━━━━━━━░░░░░░░░░░░░░░░░  3 / 15            │
│──────────────────────────────────────────────────────│
│                                                      │
│ What is the primary purpose of                       │
│ useEffect in React?                                  │
│                                                      │
│ ○ To manage component state                          │
│ ○ To synchronize with external systems               │
│ ○ To render JSX                                      │
│ ○ To create new components                           │
│                                                      │
│──────────────────────────────────────────────────────│
│ [Link] [Doc] [Quiz]       [← Prev] [Next →] [Full]  │
└──────────────────────────────────────────────────────┘
```

**Toolbar buttons:**
| Button | Behavior |
|---|---|
| [Link] | Opens the source article URL in a new browser tab |
| [Doc] | Shows the article markdown rendered on-site (inline or overlay) |
| [Quiz] | Returns to the quiz questions (active by default) |
| [← Prev] | Previous question |
| [Next →] | Next question |
| [Full] | Toggle fullscreen mode |

**Progress bar:** Shows X / Y (current question / total questions).

**After answering:**
- Highlight correct/incorrect
- Show brief explanation (AI-generated)
- On wrong answer: [Explain] button — gives deeper AI explanation citing the exact article passage
- Next button advances

**Quiz complete screen:**
```
┌──────────────────────────────────────┐
│ Quiz Complete!                        │
│                                      │
│ Score: 12 / 15 (80%)                 │
│                                      │
│ react.dev/learn — 4/5               │
│ overreacted.io/... — 5/5            │
│ kentcdodds.com/... — 3/5            │
│                                      │
│ [Review Answers]  [Back to Collection]│
│                                      │
└──────────────────────────────────────┘
```

---

### 4. Quiz History View

Shows past quiz attempts for the user.

```
┌──────────────────────────────────────┐
│ Quiz History                         │
│──────────────────────────────────────│
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ React Basics        Mar 23, 2026│ │
│ │ Score: 12/15 (80%)              │ │
│ │ [Review]                        │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ System Design       Mar 21, 2026│ │
│ │ Score: 8/10 (80%)               │ │
│ │ [Review]                        │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ React Basics        Mar 19, 2026│ │
│ │ Score: 9/15 (60%)               │ │
│ │ [Review]                        │ │
│ └──────────────────────────────────┘ │
│                                      │
└──────────────────────────────────────┘
```

**Elements:**
- List of quiz attempts, sorted by date (newest first)
- Each entry shows: collection name, date, score, percentage
- [Review] button — opens the quiz results detail (correct/incorrect answers)
- Filterable by collection

---

### 5. Chat View

Conversational interface to create/manage collections. Opened via chat icon in top bar.

```
┌──────────────────────────────────────┐
│ Chat                                 │
│──────────────────────────────────────│
│                                      │
│ AI: Hi! I can help you create       │
│    collections. Try:                 │
│    - "Create a collection about      │
│      React hooks"                    │
│    - "Find articles about system     │
│      design"                         │
│                                      │
│ You: Create a collection about React │
│    hooks with 5 articles             │
│                                      │
│ AI: I created "React Hooks" with    │
│    5 articles:                       │
│    1. react.dev/learn/...            │
│    2. ...                            │
│    [View Collection]                 │
│                                      │
│──────────────────────────────────────│
│ [Type a message...           ] [Send]│
└──────────────────────────────────────┘
```

**Capabilities (lean):**
- Create collection with a topic (AI suggests URLs)
- Add URLs to existing collection
- Basic conversation context

---

## Data Model (UI perspective)

```typescript
interface Project {
  id: string;
  name: string;
  createdAt: string;
  collections: Collection[];
}

interface Collection {
  id: string;
  projectId: string;
  name: string;
  questionsPerArticle: number; // default 5
  order: number;               // for drag reorder
  createdAt: string;
  urls: CollectionUrl[];
}

interface CollectionUrl {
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
  collectionId: string;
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
| `/` | Dashboard (progress stats + collection templates) |
| `/collections/:id` | Collection detail |
| `/collections/:id/edit` | Collection edit (manage URLs) |
| `/collections/:id/quiz` | Take quiz for collection |
| `/collections/:id/quiz/results/:attemptId` | Quiz results |
| `/history` | Quiz history |
| `/chat` | Chat view |
| `/login` | Login |
| `/register` | Register |
| `/settings` | Settings |

---

## Dashboard View (`/`)

Shows progress stats and collection templates for quick start.

```
┌──────────────────────────────────────┐
│ Welcome, John                        │
│──────────────────────────────────────│
│                                      │
│ ┌──────────┐ ┌──────────┐ ┌────────┐│
│ │ 12       │ │ 78%      │ │ 3      ││
│ │ Quizzes  │ │ Avg      │ │ Collec-││
│ │ taken    │ │ score    │ │ tions  ││
│ └──────────┘ └──────────┘ └────────┘│
│                                      │
│ Quick Start — Collection Templates   │
│                                      │
│ ┌────────────────┐ ┌────────────────┐│
│ │ React          │ │ System Design  ││
│ │ Fundamentals   │ │ Basics         ││
│ │ 5 articles     │ │ 4 articles     ││
│ │ [Use Template] │ │ [Use Template] ││
│ └────────────────┘ └────────────────┘│
│                                      │
│ [+ New Collection]                   │
│                                      │
└──────────────────────────────────────┘
```

**Progress stats:** Quizzes taken, average score, collection count. Simple counters, no charts.

**Collection templates:** Pre-built collections with curated URLs for common topics. "Use Template" clones into user's collections and auto-generates quizzes.

---

## Empty States

**No collections yet:**
```
Create your first collection to get started.
[+ New Collection]  or  [Import]
```

**Collection with no URLs:**
```
Add URLs to generate quizzes.
[https://...                    ] [Add]
```

**No quiz generated:**
```
Quiz will be generated automatically when URLs are added.
```

---

## Loading & Processing States

| State | UI |
|---|---|
| Fetching article (Jina) | Spinner on URL item + "Fetching article..." |
| Generating quiz (AI) | Spinner on URL item + "Generating quiz..." |
| Collection generation | Progress bar in collection detail + status label |
| Taking quiz | Disabled options after selection, brief delay before showing result |
| Chat thinking | Typing indicator dots |

---

## MVP Scope

### In scope
- Projects (workspaces that contain collections)
- CRUD collections
- Add/remove URLs to collections
- Import dialog (paste links / drag text or file)
- Auto-generate quiz on URL add (Jina fetch + AI generation)
- Configurable questions-per-article per collection
- Take quiz, see score
- Quiz toolbar: link to source, rendered doc view, prev/next, fullscreen
- "Explain" button on wrong answers (deeper AI explanation)
- Dashboard with progress stats (quizzes taken, avg score, collection count)
- Collection templates (pre-built collections for common topics)
- Quiz history page
- Flat sidebar navigation with search, drag reorder, context menu
- Chat to create collections
- Guest mode (existing)
- Auth (email/password, existing)

### Out of scope (future)
- Spaced repetition
- Sharing / collaborative collections
- Browser extension
- Quiz modes (speed round, review mode)
- RSS feed integration
- Export quiz as PDF
- Mobile-optimized layout
