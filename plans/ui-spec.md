# UI Spec — Article Quiz (Lean MVP)

## Overview

A tool to create collections of URLs within projects, generate AI-powered quizzes from their content, and take those quizzes. Uses an app rail + flat sidebar for navigation and a top bar for project/account controls.

---

## Layout

### Desktop

```
┌──┬──────────────┬──────────────────────────────────────┐
│  │              │                                      │
│🏠│   Collection │           Main Content               │
│📋│   Sidebar    │                                      │
│💬│              │                                      │
│⚙️│              │                                      │
│  │              │                                      │
│  │              │                                      │
│🔔│              │                                      │
│👤│              │                                      │
└──┴──────────────┴──────────────────────────────────────┘
   ↑ App Rail        ↑ Collection Sidebar
   48px wide          ~240px wide
```

With top bar spanning over sidebar + main content:

```
┌──┬─────────────────────────────────────────────────────┐
│  │ [Project Name v]                       [Bell] [Avatar]│
│  ├──────────────┬──────────────────────────────────────┤
│🏠│              │                                      │
│📋│   Collection │           Main Content               │
│💬│   Sidebar    │                                      │
│⚙️│              │                                      │
│  │              │                                      │
│🔔│              │                                      │
│👤│              │                                      │
└──┴──────────────┴──────────────────────────────────────┘
```

### Mobile

```
┌──────────────────────┐
│ ☰  Project Name v    │
├──────────────────────┤
│                      │
│   Main Content       │
│                      │
│                      │
│                      │
├──────────────────────┤
│ 🏠  📋  💬  ⚙️  👤  │
└──────────────────────┘
```

- **App rail** (desktop): 48px icon rail on far left — Home, History, Chat, Settings. Notification bell and avatar at bottom.
- **Bottom tab bar** (mobile): Same items as app rail, adapted to bottom tab bar pattern.
- **Top bar**: Project dropdown (left), notification bell + avatar (right). On mobile, adds hamburger menu to open collection sidebar as a drawer.
- **Collection sidebar** (desktop): Flat list of collections for the selected project. On mobile, opens as a drawer via hamburger.
- **Main content**: Changes based on selection.

---

## App Rail (Desktop) / Bottom Tab Bar (Mobile)

### Desktop — App Rail (48px)

```
┌──┐
│🏠│  Home (dashboard)
│📋│  History
│💬│  Chat
│⚙️│  Settings
│  │
│  │  (spacer)
│  │
│🔔│  Notifications
│👤│  Avatar / user menu
└──┘
```

### Mobile — Bottom Tab Bar

```
┌──────────────────────────────┐
│  🏠    📋    💬    ⚙️    👤  │
│ Home History Chat  Set  You  │
└──────────────────────────────┘
```

| Element | Behavior |
|---|---|
| Home | Navigates to user dashboard |
| History | Opens quiz history page |
| Chat | Opens chat panel (desktop: side panel that shrinks layout; mobile: full screen) |
| Settings | Opens settings page |
| Notifications | Desktop: bell icon at bottom of rail, opens dropdown. Mobile: accessible from avatar/user menu |
| Avatar | User menu (profile, logout) |

---

## Top Bar

```
┌──────────────────────────────────────────────────────┐
│ [Project Name v]                        [Bell] [Avatar]│
└──────────────────────────────────────────────────────┘
```

On mobile, adds hamburger menu on the left:

```
┌──────────────────────────────────────────────────────┐
│ [☰] [Project Name v]                                 │
└──────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---|---|
| Hamburger (mobile only) | Opens collection sidebar as a drawer |
| Project dropdown | Select/switch active project (project = workspace, contains collections). Includes "Move" sub-menu target for context menu |
| Notification bell (desktop) | Opens notification dropdown |
| Profile avatar | User menu (profile, logout) |

---

## Notifications

Notifications are fetched from API and link to relevant collections/quizzes.

### Desktop — Dropdown

Triggered by bell icon in app rail. Grouped by time (Today, Earlier).

```
┌────────────────────────────┐
│ Notifications  [Mark all read]│
│────────────────────────────│
│ Today                       │
│ ┌────────────────────────┐ │
│ │ ● React Basics quiz     │ │
│ │   ready — 23 questions  │ │
│ └────────────────────────┘ │
│ ┌────────────────────────┐ │
│ │   Import complete       │ │
│ │   "CSS Layout" — 5 links│ │
│ └────────────────────────┘ │
│ Earlier                     │
│ ┌────────────────────────┐ │
│ │   Quiz generation failed│ │
│ │   "Node.js APIs" — retry│ │
│ └────────────────────────┘ │
└────────────────────────────┘
```

### Mobile — Full Screen Overlay

Same content, presented as a full-screen overlay with a close button. Accessible from avatar/user menu.

**Elements:**
- Grouped by time (Today, Earlier)
- Unread indicator: dot on item (not bold text)
- Each notification links to relevant collection or quiz
- [Mark all as read] action
- Filterable by type (All | Quizzes | Collections)

---

## Collection Sidebar — Flat Navigation

Flat list of collections within the selected project. No nesting, no collapsing. On mobile, opens as a drawer via hamburger button.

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
| [Import] button | Opens import dialog |
| Collection link | Opens collection view in main content |

### Import Dialog

Modal dialog for importing links into a new or existing collection.

```
┌─────────────────────────────────┐
│ Import Links                     │
│──────────────────────────────────│
│ ○ Create new collection          │
│   [Collection name          ]    │
│ ○ Add to existing collection     │
│   [Select collection       v]    │
│──────────────────────────────────│
│ ┌──────────────────────────────┐ │
│ │ Paste links or drag files    │ │
│ │ here...                      │ │
│ │                              │ │
│ │                              │ │
│ └──────────────────────────────┘ │
│                                  │
│            [Cancel] [Import]     │
└──────────────────────────────────┘
```

**Elements:**
- Radio toggle: "Create new collection" (with name input) or "Add to existing collection" (with collection picker dropdown)
- Textarea for pasting links (one per line or comma-separated)
- Drag-and-drop zone: supports dragging text or files into the textarea
- [Cancel] and [Import] buttons

### Collection Link Interactions

| Action | Behavior |
|---|---|
| Click | Opens collection view in main content |
| Drag | Reorder collections (draggable) |
| Right-click | Context menu (see below) |

### Context Menu

```
Duplicate
Rename
Move →  [project picker sub-menu]
────────
Delete
```

- **Duplicate**: Creates a copy of the collection in the same project
- **Rename**: Focuses inline name edit on the sidebar item
- **Move**: Opens a sub-menu/dialog with project picker to move collection to a different project
- **Delete**: Confirmation dialog before deleting. Separated by divider, styled in red/destructive

---

## Views

### 1. Collection View

Single unified view when a collection is selected. Combines overview stats with URL management — no separate edit view.

```
┌──────────────────────────────────────┐
│ React Basics                         │
│ ┌─────┐ 5 links · 23 questions      │
│ │ 72% │ Quiz: Ready                  │
│ │  ↑  │                              │
│ └─────┘ [Start Quiz]                 │
│──────────────────────────────────────│
│ Add URL: [https://...         ] [Add]│
│──────────────────────────────────────│
│ react.dev/learn           ✅ 5q  [x]│
│ overreacted.io/...        ⏳      [x]│
│ kentcdodds.com/...    ❌ [retry] [x]│
│──────────────────────────────────────│
│ Questions per article: [5 v]         │
│ [Regenerate All]                     │
└──────────────────────────────────────┘
```

**Header section:**
- Collection name (editable inline — click to edit)
- Progress pie — based on quiz score history. Uses weighted recent average (last 3 attempts weighted 3:2:1). Trend arrow indicator (↑↓→) next to percentage
- Link count and question count (static display)
- Quiz generation status — label (generating / ready / partial / error)
- [Start Quiz] button — disabled until quiz status is `ready`

**URL management section:**
- URL input + [Add] button
- List of URLs with:
  - Title or URL display
  - Generation status icon (✅ generated with question count, ⏳ generating, ❌ error with retry link)
  - [x] remove button
- Questions per article setting (dropdown, default 5)
- [Regenerate All] button

**Quiz generation statuses:**
- `generating` — Jina fetch + AI generation in progress (auto-starts on add)
- `ready` — all quizzes generated, shows question count
- `partial` — some URLs generated, some pending or failed
- `error` — generation failed

> URLs auto-generate on add — no manual "Generate" step needed.

---

### 2. Quiz View

Full-screen quiz experience. Entered from "Start Quiz" on a collection. Only accessible when quiz status is `ready`. If generation is still in progress or errored, shows a status message instead of questions.

```
┌──────────────────────────────────────────────────────┐
│ React Basics Quiz                    [🔗 Source] [⛶] │
│ ━━━━━━━━━━━━━━━━░░░░░░░░░░░░░░░░  3 / 15            │
│──────────────────────────────────────────────────────│
│ [Doc | Quiz]                                         │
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
│                             [← Prev] [Next →]        │
└──────────────────────────────────────────────────────┘
```

**Header:**
- Collection quiz title
- [Source] icon button — opens the source article URL in a new browser tab
- [Fullscreen] icon button — toggles fullscreen mode
- Progress bar with X / Y (current question / total questions)

**View toggle — Segmented control:**
- **[Doc]** — Shows the article markdown rendered on-site. Replaces the question area. Allows reading the source material for the current question
- **[Quiz]** — Shows the quiz questions (active by default)

This separates navigation actions (Source opens new tab) from view toggles (Doc/Quiz swap content in-place).

**Bottom toolbar:**
- [← Prev] — Previous question
- [Next →] — Next question

**After answering:**
- Highlight correct/incorrect
- Show brief explanation (AI-generated)
- On wrong answer: [Explain] button — gives deeper AI explanation citing the exact article passage
- Next button advances

**Not-ready states (when quiz isn't `ready`):**
- `generating`: "Quiz is being generated... X/Y articles processed" with progress indication
- `error`: "Quiz generation failed. [Back to Collection]"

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

Quiz attempt is written to history on completion.

---

### 3. Quiz History View

Shows past quiz attempts. Accessed via History icon in app rail / bottom tab bar.

```
┌──────────────────────────────────────┐
│ Quiz History              [Filter v] │
│ Score trend: ╱‾‾╲╱‾‾‾               │
│──────────────────────────────────────│
│ ▾ React Basics (3 attempts)         │
│ ┌──────────────────────────────────┐ │
│ │ 80%  ·  Mar 23, 2026   [Review] │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ 60%  ·  Mar 19, 2026   [Review] │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ 40%  ·  Mar 15, 2026   [Review] │ │
│ └──────────────────────────────────┘ │
│                                      │
│ ▾ System Design (1 attempt)         │
│ ┌──────────────────────────────────┐ │
│ │ 80%  ·  Mar 21, 2026   [Review] │ │
│ └──────────────────────────────────┘ │
│                                      │
└──────────────────────────────────────┘
```

**Elements:**
- Compact sparkline/trend chart at the top showing score trajectory over time
- Attempts grouped by collection, with expandable sections
- Each entry shows: score percentage, date, [Review] button
- [Filter] dropdown: filter by collection
- [Review] button opens quiz results detail (correct/incorrect answers with explanations)

---

### 4. Chat View (Feature Flag)

Conversational interface to create/manage collections. Behind a feature flag for MVP.

**Desktop:** Opens as a slide-over panel on the right (~360px), overlaying the main content. Simpler than layout shrinking — no reflow needed.

**Mobile:** Opens as a full-screen view.

```
┌──────────────────────────────────────┐
│ Chat                            [x]  │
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

**Desktop layout with chat open:**

```
┌──┬─────────────────────────────────────────────────────────────┐
│  │ [Project Name v]                              [Bell] [Avatar]│
│  ├──────────────┬──────────────────────────────────────────────┤
│🏠│              │                          ┌───────────────────┤
│📋│  Collection  │    Main Content          │  Chat Panel       │
│💬│  Sidebar     │    (unchanged)           │  ~360px overlay   │
│⚙️│              │                          │                   │
└──┴──────────────┴──────────────────────────┴───────────────────┘
```

**Capabilities (lean):**
- Create collection with a topic (AI suggests URLs)
- Add URLs to existing collection
- Basic conversation context

---

## Onboarding Flow

Shown on first login after account creation. Guides user to first value.

### Steps

1. **Welcome** — Brief intro to the app
2. **Create your first project** — Name input, create button
3. **Create your first collection** — Option to: name a new collection, pick a template, or import links
4. **Add URLs** — If they chose empty collection: URL input. If template: show pre-filled URLs
5. **Watch quiz generate** — Show generation progress, celebrate when ready

### Post-Onboarding

A progress checklist persists on the dashboard until completed:

```
┌──────────────────────────────────┐
│ Getting Started            2/4 ✓ │
│──────────────────────────────────│
│ ✅ Create a project              │
│ ✅ Create a collection           │
│ ○  Take your first quiz          │
│ ○  Review your results           │
│                    [Dismiss]     │
└──────────────────────────────────┘
```

Dismissible after completion or manually.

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

interface Notification {
  id: string;
  type: 'quiz_ready' | 'import_complete' | 'generation_failed';
  message: string;
  linkTo: string;            // route to navigate to
  read: boolean;
  createdAt: string;
}
```

---

## Route Structure

| Route | View |
|---|---|
| `/` | Dashboard (progress stats + collection templates + onboarding checklist) |
| `/collections/:id` | Collection view (overview + URL management) |
| `/collections/:id/quiz` | Take quiz for collection |
| `/collections/:id/quiz/results/:attemptId` | Quiz results |
| `/history` | Quiz history |
| `/chat` | Chat view (mobile full-screen; desktop renders as side panel) |
| `/onboarding` | Onboarding flow (first-time users) |
| `/login` | Login |
| `/register` | Register |
| `/settings` | Settings |

---

## Dashboard View (`/`)

Shows progress stats, onboarding checklist (if incomplete), and collection templates.

```
┌──────────────────────────────────────┐
│ Welcome, John                        │
│──────────────────────────────────────│
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ Getting Started           3/4 ✓ │ │
│ │ ✅ Create a project             │ │
│ │ ✅ Create a collection          │ │
│ │ ✅ Take your first quiz         │ │
│ │ ○  Review your results          │ │
│ └──────────────────────────────────┘ │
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

**Onboarding checklist:** Shown until all steps completed or manually dismissed. Disappears after completion.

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

**Quiz history empty:**
```
No quizzes taken yet.
Complete a quiz to see your history and track progress.
```

---

## Loading & Processing States

| State | UI |
|---|---|
| Fetching article (Jina) | Spinner on URL item + "Fetching article..." |
| Generating quiz (AI) | Spinner on URL item + "Generating quiz..." |
| Collection generation | Progress bar in collection header + status label |
| Taking quiz | Disabled options after selection, brief delay before showing result |
| Chat thinking | Typing indicator dots |
| Quiz not ready | Status message on quiz page: generating progress or error |

---

## MVP Scope

### In scope
- Projects (workspaces that contain collections)
- Onboarding flow (project creation → first collection → first quiz)
- CRUD collections (single unified view, no separate edit page)
- Add/remove URLs to collections
- Import dialog (paste links / drag text or file, new or existing collection)
- Auto-generate quiz on URL add (Jina fetch + AI generation)
- Configurable questions-per-article per collection
- Take quiz, see score
- Quiz view: segmented Doc/Quiz toggle, source link, prev/next, fullscreen
- "Explain" button on wrong answers (deeper AI explanation)
- Dashboard with progress stats (quizzes taken, avg score, collection count)
- Collection templates (pre-built collections for common topics)
- Quiz history page with trend visualization and collection grouping
- App rail (desktop) / bottom tab bar (mobile) navigation
- Flat collection sidebar with search, drag reorder, context menu (duplicate, rename, move, delete)
- Notifications (dropdown on desktop, full-screen overlay on mobile, grouped by time)
- Chat to create collections (feature flag)
- Guest mode (existing)
- Auth (email/password, existing)

### Out of scope (future)
- Spaced repetition
- Sharing / collaborative collections
- Browser extension
- Quiz modes (speed round, review mode)
- RSS feed integration
- Export quiz as PDF
- Mobile-optimized layout (beyond basic responsive)
