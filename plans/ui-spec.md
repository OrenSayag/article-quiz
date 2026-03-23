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
| Chat | Opens chat panel (desktop: slide-over overlay; mobile: full screen) |
| Settings | Opens user settings page |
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
| Project dropdown | Select/switch active project. Contains: project list, divider, "New Project", "Project Settings" |
| Notification bell (desktop) | Opens notification dropdown |
| Profile avatar | User menu (profile, logout) |

### Project Dropdown

```
┌──────────────────────────┐
│ ✓ My Learning Project    │
│   Work — System Design   │
│   Personal — Frontend    │
│──────────────────────────│
│ + New Project            │
│ ⚙ Project Settings       │
└──────────────────────────┘
```

- **Project list**: Click to switch. Checkmark on active project.
- **New Project**: Creates new project (name input inline or modal).
- **Project Settings**: Opens modal/page with rename and delete (with confirmation + warning about contained collections being deleted). This is *project* settings — the app rail settings icon is for *user* settings.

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

### Selected State

Active collection indicated by: 3px left border accent (primary color) + subtle background tint. Non-selected items show lighter background tint on hover.

```
┌──────────────────┐
│ [Search...      ]│
│ [+] [Import]     │
│──────────────────│
│ ┃ React Basics   │  ← selected (left border + bg tint)
│   System Design  │
│   CSS Layout     │
│   TypeScript     │
│   Node.js APIs   │
└──────────────────┘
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
- Progress pie — based on quiz score history. Uses weighted recent average (last 3 attempts weighted 3:2:1). Trend arrow indicator (↑↓→) next to percentage. **Never-quizzed state:** dashed/empty ring outline with "Not started" label (not 0% — that implies failure)
- Link count and question count (static display)
- Quiz generation status — label (generating / ready / partial / error)
- [Start Quiz] button — disabled until quiz status is `ready`. No confirmation prompt on retake, even at 100% — just starts fresh

**URL management section:**
- URL input + [Add] button
- List of URLs with:
  - Title or URL display
  - Generation status icon (✅ generated with question count, ⏳ generating, ❌ error with retry link)
  - [x] remove button
- URLs displayed in chronological order (added order), not reorderable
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

**Questions are snapshotted at quiz start** — the full question set is copied into the `QuizAttempt` when the user clicks "Start Quiz". If the collection is edited mid-quiz (URLs removed, questions regenerated), the active quiz is unaffected. Questions are **randomized per attempt** to prevent memorizing answer positions.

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
- [Source] icon button — opens the source article URL for the current question in a new browser tab
- [Fullscreen] icon button — toggles fullscreen mode
- Progress bar with X / Y (current question / total questions)

**View toggle — Segmented control:**
- **[Doc]** — Shows the article markdown rendered on-site for the *current question's source article*. Replaces the question area (question is hidden). Shows truncated source URL at top of doc area for clarity. When user hits Next while in Doc view, switches to the next question's article (or stays the same if consecutive questions share the same source)
- **[Quiz]** — Shows the quiz questions (active by default)

This separates navigation actions (Source opens new tab) from view toggles (Doc/Quiz swap content in-place).

**Question types:** Multiple choice only for MVP — 4 options, single correct answer (radio buttons). True/false is handled as 2-option multiple choice. Multi-select and free-text are out of scope.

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

### Review Answers View

Accessed from [Review Answers] on quiz complete screen or [Review] in quiz history. **Reuses the quiz view component in read-only mode** — no new UI to build.

- All questions shown with the user's selected answer highlighted (green if correct, red if incorrect)
- Correct answer always highlighted in green
- Explanation visible for every question (no need to click [Explain])
- Doc/Quiz toggle and Source link still functional — user can cross-reference wrong answers with the article
- Prev/Next navigate freely through all questions
- No fullscreen toggle needed
- Progress bar shows position but no "unanswered" state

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
- [Review] button opens review answers view (quiz view in read-only mode)

---

### 4. Chat View (Feature Flag)

Conversational interface to create/manage collections. Behind a feature flag for MVP.

**Desktop:** Opens as a slide-over panel on the right (~360px), overlaying the main content. Simpler than layout shrinking — no reflow needed.

**Mobile:** Opens as a full-screen view.

**Context-aware:** The chat knows the current project, and if a collection is open, that collection. Users can say "add these URLs" without naming the collection. The AI greeting reflects context (e.g., "You're viewing React Basics. I can help add URLs or create a new collection in My Learning Project.").

```
┌──────────────────────────────────────┐
│ Chat                            [x]  │
│──────────────────────────────────────│
│                                      │
│ AI: You're viewing React Basics.    │
│    I can help you:                   │
│    - Add URLs to this collection     │
│    - Create a new collection         │
│    - Find articles about a topic     │
│                                      │
│ You: Add 3 articles about useEffect  │
│                                      │
│ AI: I added 3 articles to           │
│    "React Basics":                   │
│    1. react.dev/learn/...            │
│    2. overreacted.io/...             │
│    3. ...                            │
│    Quizzes are generating now.       │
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
- Add URLs to existing collection (context-aware — knows current collection)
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
  order: number;               // for drag reorder in sidebar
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
  addedAt: string;            // for chronological display order
}

interface Quiz {
  id: string;
  questions: Question[];
  generatedAt: string;
}

interface Question {
  id: string;
  text: string;
  options: string[];          // 2-4 options (4 for multiple choice, 2 for true/false)
  correctIndex: number;       // single correct answer
  explanation: string;
  sourceUrl: string;          // which URL this question came from
}

interface QuizAttempt {
  id: string;
  collectionId: string;
  questions: Question[];      // snapshotted at quiz start — frozen copy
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
| `/collections/:id/quiz/review/:attemptId` | Review answers (quiz view in read-only mode) |
| `/history` | Quiz history |
| `/chat` | Chat view (mobile full-screen; desktop renders as slide-over panel) |
| `/onboarding` | Onboarding flow (first-time users) |
| `/login` | Login |
| `/register` | Register |
| `/settings` | User settings |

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
- Projects (workspaces that contain collections, with CRUD via project dropdown)
- Onboarding flow (project creation → first collection → first quiz)
- CRUD collections (single unified view, no separate edit page)
- Add/remove URLs to collections
- Import dialog (paste links / drag text or file, new or existing collection)
- Auto-generate quiz on URL add (Jina fetch + AI generation)
- Configurable questions-per-article per collection
- Multiple choice questions only (4 options single answer; true/false as 2-option variant)
- Take quiz (questions snapshotted + randomized per attempt), see score
- Quiz view: segmented Doc/Quiz toggle, source link, prev/next, fullscreen
- Review answers view (quiz view in read-only mode, reused component)
- "Explain" button on wrong answers (deeper AI explanation)
- Dashboard with progress stats (quizzes taken, avg score, collection count)
- Collection templates (pre-built collections for common topics)
- Quiz history page with trend visualization and collection grouping
- App rail (desktop) / bottom tab bar (mobile) navigation
- Flat collection sidebar with search, drag reorder, context menu (duplicate, rename, move, delete), selected state styling
- Notifications (dropdown on desktop, full-screen overlay on mobile, grouped by time)
- Chat to create collections (feature flag, context-aware, slide-over panel)
- Guest mode (existing)
- Auth (email/password, existing)

### Out of scope (future)
- Multi-select / free-text question types
- URL reorder within collections
- Spaced repetition
- Sharing / collaborative collections
- Browser extension
- Quiz modes (speed round, review mode)
- RSS feed integration
- Export quiz as PDF
- Mobile-optimized layout (beyond basic responsive)
