# Frontend Spec — Article Quiz (Lean MVP)

Companion to `ui-spec.md` and `backend-spec.md`. Covers frontend architecture, component structure, state management, API integration, and implementation details.

**Stack:** React 19 + React Router 7 + TanStack React Query + Tailwind v4 + shadcn/Radix + Vite

---

## Directory Structure

Extends the existing structure. New directories in **bold**.

```
apps/ui/src/
├── components/
│   ├── ui/                            # shadcn components (existing)
│   ├── app-sidebar.tsx                # existing → replaced by new layout
│   ├── **app-rail.tsx**               # App rail (desktop) / bottom tab bar (mobile)
│   ├── **collection-sidebar.tsx**     # Collection list sidebar
│   ├── **top-bar.tsx**                # Project dropdown + avatar
│   ├── **notification-dropdown.tsx**  # Notification bell dropdown
│   ├── **notification-overlay.tsx**   # Mobile full-screen notifications
│   ├── **chat-panel.tsx**             # Chat slide-over panel
│   ├── **import-dialog.tsx**          # Import links modal
│   ├── **context-menu.tsx**           # Collection context menu
│   ├── **progress-pie.tsx**           # Circular progress indicator
│   ├── **inline-edit.tsx**            # Inline text editing with pencil icon
│   ├── **keyboard-shortcuts.tsx**     # Shortcuts overlay (quiz)
│   ├── theme-provider.tsx             # existing
│   ├── theme-toggle.tsx               # existing
│   ├── dir-provider.tsx               # existing
│   └── error-page.tsx                 # existing
├── layouts/
│   ├── authenticated-layout.tsx       # existing → refactored for new shell
│   ├── **app-shell.tsx**              # App rail + sidebar + top bar + main content
│   └── **quiz-layout.tsx**            # Full-screen quiz layout (no shell)
├── pages/
│   ├── login.tsx                      # existing
│   ├── register.tsx                   # existing
│   ├── dashboard.tsx                  # existing → rewritten
│   ├── settings.tsx                   # existing
│   ├── **onboarding.tsx**             # Onboarding flow
│   ├── **collection.tsx**             # Collection view
│   ├── **quiz.tsx**                   # Quiz view (take quiz)
│   ├── **quiz-review.tsx**            # Review answers (read-only quiz)
│   ├── **history.tsx**                # Quiz history
│   └── not-found.tsx                  # existing
├── services/
│   ├── api/
│   │   └── api-client.ts             # existing
│   ├── auth/                          # existing
│   ├── **projects/**
│   │   ├── project-queries.ts         # React Query definitions
│   │   └── project-types.ts
│   ├── **collections/**
│   │   ├── collection-queries.ts
│   │   └── collection-types.ts
│   ├── **collection-urls/**
│   │   ├── collection-url-queries.ts
│   │   └── collection-url-types.ts
│   ├── **quiz/**
│   │   ├── quiz-queries.ts
│   │   └── quiz-types.ts
│   ├── **history/**
│   │   ├── history-queries.ts
│   │   └── history-types.ts
│   ├── **notifications/**
│   │   ├── notification-queries.ts
│   │   └── notification-types.ts
│   ├── **templates/**
│   │   ├── template-queries.ts
│   │   └── template-types.ts
│   ├── **chat/**
│   │   ├── chat-api.ts
│   │   └── chat-types.ts
│   ├── **onboarding/**
│   │   ├── onboarding-queries.ts
│   │   └── onboarding-types.ts
│   └── **events/**
│       └── sse-client.ts              # Server-Sent Events connection
├── hooks/
│   ├── use-mobile.ts                  # existing
│   ├── use-dir.ts                     # existing
│   ├── **use-online-status.ts**       # Connectivity detection
│   ├── **use-keyboard-shortcut.ts**   # Global keyboard shortcut handler
│   └── **use-local-quiz-sync.ts**     # Offline quiz answer persistence
├── config/
│   └── nav.ts                         # existing → updated for app rail items
├── i18n/                              # existing
├── lib/
│   ├── utils.ts                       # existing
│   └── **feature-flags.ts**           # Feature flag checks (chat, etc.)
├── main.tsx                           # existing → routes updated
└── index.css                          # existing
```

---

## Route Configuration

Updates to `main.tsx`:

```typescript
<Routes>
  {/* Public routes */}
  <Route path="/login" element={<LoginPage />} />
  <Route path="/register" element={<RegisterPage />} />

  {/* Protected routes with app shell */}
  <Route element={<AuthenticatedLayout />}>
    <Route element={<AppShell />}>
      <Route index element={<DashboardPage />} />
      <Route path="collections/:id" element={<CollectionPage />} />
      <Route path="history" element={<HistoryPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="onboarding" element={<OnboardingPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>

    {/* Full-screen routes (no shell) */}
    <Route element={<QuizLayout />}>
      <Route path="collections/:id/quiz" element={<QuizPage />} />
      <Route path="collections/:id/quiz/review/:attemptId" element={<QuizReviewPage />} />
    </Route>
  </Route>
</Routes>
```

`/chat` is not a route — the chat panel is toggled via app rail state. On mobile, chat renders as a full-screen overlay within the app shell.

---

## Layout Architecture

### AuthenticatedLayout

Existing wrapper. Handles:
- Auth check (redirects to `/login` if not authenticated)
- `AuthContext` provider (user, setUser)
- SSE connection setup (see Events section)
- Online/offline detection

### AppShell

New layout wrapping all non-quiz protected routes:

```
┌──┬─────────────────────────────────────────────────────┐
│  │ TopBar                                              │
│  ├──────────────┬──────────────────────────────────────┤
│R │              │                                      │
│A │  Collection  │           <Outlet />                 │
│I │  Sidebar     │                                      │
│L │              │                                      │
└──┴──────────────┴──────────────────────────────────────┘
```

**State managed in AppShell:**
- `activeProjectId` — from URL or localStorage, synced to project dropdown
- `isSidebarOpen` — desktop: always true; mobile: toggled via hamburger
- `isChatOpen` — toggles chat slide-over panel
- `isNotificationOpen` — toggles notification dropdown

### QuizLayout

Minimal layout for quiz views. No shell, no sidebar, no top bar. Just `<Outlet />` filling the viewport. The quiz page component handles its own header with exit button.

---

## State Management Strategy

### Server State — React Query

All API data uses React Query. Follows the existing service module pattern from CLAUDE.md:

```
services/[feature]/[feature]-queries.ts  → query/mutation definitions
services/[feature]/[feature]-types.ts    → TypeScript types
```

**Query key conventions:**

```typescript
// List queries
['projects']
['collections', projectId]
['collection-urls', collectionId]
['notifications']
['templates']
['history', { collectionId? }]
['history', 'stats']
['history', 'trend']
['onboarding', 'status']

// Detail queries
['collections', collectionId]
['quiz-attempts', attemptId]
```

**Invalidation rules:**

| Mutation | Invalidates |
|---|---|
| Add/remove URL | `['collection-urls', collectionId]`, `['collections', collectionId]` |
| Create/delete collection | `['collections', projectId]` |
| Complete quiz | `['history', *]`, `['collections', collectionId]` (pie recalculates) |
| Mark notification read | `['notifications']` |
| Clone template | `['collections', projectId]` |

### Client State — Component Hooks

Per CLAUDE.md pattern: component-specific state lives in hooks at the bottom of the page file.

**Shared client state (via context or URL):**

| State | Storage | Reason |
|---|---|---|
| Active project ID | URL param or localStorage | Persists across sessions, shareable |
| Selected collection ID | URL (`/collections/:id`) | Directly in route |
| Chat open/closed | Component state in AppShell | Ephemeral |
| Notification dropdown open | Component state in AppShell | Ephemeral |
| Quiz answers (offline) | localStorage | Survives page refresh, syncs on reconnect |
| Sidebar open (mobile) | Component state in AppShell | Ephemeral |

### No Global State Store

No Zustand, Redux, or global store. React Query handles server state. Component state handles the rest. Context is used only for auth (existing) and project selection.

---

## Service Modules

### Example: Collections Service

```typescript
// services/collections/collection-types.ts
export interface Collection {
  id: string;
  projectId: string;
  name: string;
  questionsPerArticle: number;
  order: number;
  createdAt: string;
  status: 'generating' | 'ready' | 'partial' | 'error'; // computed by backend
  urlCount: number;
  questionCount: number;
  progressPie: { percentage: number; trend: 'up' | 'down' | 'stable' } | null;
}

// services/collections/collection-queries.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type { Collection } from './collection-types';

export const collectionQueries = {
  list: (projectId: string) => ({
    queryKey: ['collections', projectId] as const,
    queryFn: () => apiClient.get<Collection[]>(`/api/projects/${projectId}/collections`),
    enabled: !!projectId,
  }),
  detail: (collectionId: string) => ({
    queryKey: ['collections', collectionId] as const,
    queryFn: () => apiClient.get<Collection>(`/api/collections/${collectionId}`),
    enabled: !!collectionId,
  }),
};

export const useCollections = (projectId: string) =>
  useQuery(collectionQueries.list(projectId));

export const useCollection = (collectionId: string) =>
  useQuery(collectionQueries.detail(collectionId));

export const useCreateCollection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { projectId: string; name: string }) =>
      apiClient.post<Collection>(`/api/projects/${data.projectId}/collections`, { name: data.name }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['collections', variables.projectId] });
    },
  });
};

export const useReorderCollections = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { projectId: string; orderedIds: string[] }) =>
      apiClient.patch(`/api/collections/reorder`, data),
    onMutate: async ({ projectId, orderedIds }) => {
      // Optimistic reorder
      await queryClient.cancelQueries({ queryKey: ['collections', projectId] });
      const previous = queryClient.getQueryData<Collection[]>(['collections', projectId]);
      if (previous) {
        const reordered = orderedIds.map(id => previous.find(c => c.id === id)!).filter(Boolean);
        queryClient.setQueryData(['collections', projectId], reordered);
      }
      return { previous, projectId };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['collections', context.projectId], context.previous);
      }
    },
  });
};
```

### Example: Collection URLs Service (with optimistic add)

```typescript
// services/collection-urls/collection-url-queries.ts

export const useAddUrl = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { collectionId: string; url: string }) =>
      apiClient.post(`/api/collections/${data.collectionId}/urls`, { url: data.url }),
    onMutate: async ({ collectionId, url }) => {
      // Optimistic: add URL with 'processing' status immediately
      await queryClient.cancelQueries({ queryKey: ['collection-urls', collectionId] });
      const previous = queryClient.getQueryData<CollectionUrl[]>(['collection-urls', collectionId]);
      const optimistic: CollectionUrl = {
        id: `temp-${Date.now()}`,
        url,
        title: null,
        status: 'processing',
        articleMarkdown: null,
        quiz: null,
        addedAt: new Date().toISOString(),
      };
      queryClient.setQueryData(['collection-urls', collectionId], [...(previous || []), optimistic]);
      return { previous, collectionId };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['collection-urls', context.collectionId], context.previous);
      }
    },
    onSettled: (_data, _err, { collectionId }) => {
      queryClient.invalidateQueries({ queryKey: ['collection-urls', collectionId] });
    },
  });
};
```

---

## SSE (Server-Sent Events) Integration

### Connection Manager

```typescript
// services/events/sse-client.ts

export function createSSEConnection(
  onEvent: (event: SSEEvent) => void,
  onError?: () => void,
): () => void {
  const source = new EventSource('/api/events', { withCredentials: true });

  source.addEventListener('url_status_changed', (e) => {
    onEvent({ type: 'url_status_changed', data: JSON.parse(e.data) });
  });

  source.addEventListener('collection_status_changed', (e) => {
    onEvent({ type: 'collection_status_changed', data: JSON.parse(e.data) });
  });

  source.addEventListener('notification_created', (e) => {
    onEvent({ type: 'notification_created', data: JSON.parse(e.data) });
  });

  source.onerror = () => onError?.();

  return () => source.close();
}
```

### React Query Invalidation via SSE

In `AuthenticatedLayout`, connect SSE and invalidate relevant queries:

```typescript
function useSSEInvalidation() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const cleanup = createSSEConnection((event) => {
      switch (event.type) {
        case 'url_status_changed':
          queryClient.invalidateQueries({
            queryKey: ['collection-urls', event.data.collectionId],
          });
          break;
        case 'collection_status_changed':
          queryClient.invalidateQueries({
            queryKey: ['collections', event.data.collectionId],
          });
          break;
        case 'notification_created':
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
          break;
      }
    });
    return cleanup;
  }, [queryClient]);
}
```

No custom state management for real-time updates. SSE events trigger React Query invalidation → automatic refetch → UI updates.

---

## Key Component Implementations

### AppRail

Desktop: 48px fixed column on the far left. Mobile: fixed bottom tab bar.

```typescript
// components/app-rail.tsx
// Uses useIsMobile() to switch rendering
// Items: Home, History, Chat, Settings + (desktop only) Notifications bell, Avatar
// Active state from current route (useLocation)
// Chat click → toggles isChatOpen in AppShell
// Notification bell → toggles notification dropdown
// Badge on bell → unread count from useNotifications() query
```

### CollectionSidebar

Desktop: 240px panel next to app rail. Mobile: drawer via Sheet component.

```typescript
// components/collection-sidebar.tsx
// Uses useCollections(activeProjectId) for list
// Search: local filter state (debounced, client-side — full list is loaded)
// Drag reorder: @dnd-kit/sortable → calls useReorderCollections mutation on drop
// Selected state: match route param collectionId
// Context menu: Radix ContextMenu → Duplicate, Rename, Move, Delete
// Long-press on mobile: same context menu via onContextMenu
```

### CollectionPage

Single unified view. Hook at bottom of file per pattern.

```typescript
// pages/collection.tsx

export default function CollectionPage() {
  const { id } = useParams<{ id: string }>();
  const { collection, urls, search, handlers } = useCollectionView(id!);
  // ... clean JSX
}

function useCollectionView(collectionId: string) {
  const { data: collection } = useCollection(collectionId);
  const { data: urls } = useCollectionUrls(collectionId);
  const addUrl = useAddUrl();
  const removeUrl = useRemoveUrl();

  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  const filteredUrls = useMemo(() => {
    if (!urls || !debouncedSearch) return urls || [];
    return urls.filter(u =>
      (u.title || u.url).toLowerCase().includes(debouncedSearch.toLowerCase())
    );
  }, [urls, debouncedSearch]);

  const handleAddUrl = async () => {
    // Format validation
    // Duplicate check (client-side against current urls)
    // Call addUrl.mutate()
    // Toast on success
  };

  const handleRemoveUrl = (urlId: string) => {
    // Call removeUrl.mutate()
    // Toast with undo (5s window)
  };

  return {
    collection,
    urls: filteredUrls,
    totalUrlCount: urls?.length || 0,
    search: { query: searchQuery, setQuery: setSearchQuery },
    handlers: { handleAddUrl, handleRemoveUrl, /* ... */ },
  };
}
```

### QuizPage

Full-screen, no shell. Manages quiz attempt lifecycle.

```typescript
// pages/quiz.tsx

export default function QuizPage() {
  const { id } = useParams<{ id: string }>();
  const quiz = useQuizSession(id!);
  // ... clean JSX with segmented control, question display, toolbar
}

function useQuizSession(collectionId: string) {
  const navigate = useNavigate();
  const startQuiz = useStartQuiz();
  const submitAnswer = useSubmitAnswer();
  const completeQuiz = useCompleteQuiz();

  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'quiz' | 'doc'>('quiz');
  const [answers, setAnswers] = useState<Map<string, number>>(new Map());
  const { saveOffline, loadOffline } = useLocalQuizSync();

  // Start quiz on mount
  useEffect(() => {
    startQuiz.mutateAsync({ collectionId }).then(setAttempt);
  }, [collectionId]);

  // Keyboard shortcuts
  useKeyboardShortcut({
    '1': () => selectOption(0),
    '2': () => selectOption(1),
    '3': () => selectOption(2),
    '4': () => selectOption(3),
    'ArrowRight': () => next(),
    'n': () => next(),
    'ArrowLeft': () => prev(),
    'p': () => prev(),
    'd': () => toggleView(),
    's': () => openSource(),
    'f': () => toggleFullscreen(),
    'Escape': () => confirmExit(),
    'Enter': () => confirmAnswer(),
    '?': () => toggleShortcuts(),
  });

  const selectOption = (index: number) => { /* ... */ };
  const confirmAnswer = () => {
    // Submit to server
    // Save to localStorage (offline resilience)
    // Advance to next
  };

  return {
    attempt,
    currentQuestion: attempt?.questionsSnapshot[currentIndex],
    currentIndex,
    total: attempt?.total || 0,
    viewMode,
    answers,
    handlers: { selectOption, confirmAnswer, next, prev, toggleView, /* ... */ },
  };
}
```

### QuizReviewPage

Reuses quiz view in read-only mode:

```typescript
// pages/quiz-review.tsx

export default function QuizReviewPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { data: attempt } = useQuizAttempt(attemptId!);
  // Renders same quiz UI components but:
  // - All answers visible and highlighted (green/red)
  // - Explanations + source quotes always shown
  // - No answer selection
  // - No keyboard shortcuts for answering (only navigation)
}
```

---

## Offline Quiz Resilience

### useLocalQuizSync Hook

```typescript
// hooks/use-local-quiz-sync.ts

const STORAGE_KEY = 'article-quiz-offline-answers';

export function useLocalQuizSync() {
  const syncAnswers = useSyncAnswers(); // mutation to POST /quiz-attempts/:id/sync
  const isOnline = useOnlineStatus();

  const saveOffline = (attemptId: string, answers: Answer[]) => {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    stored[attemptId] = answers;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  };

  const loadOffline = (attemptId: string): Answer[] | null => {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return stored[attemptId] || null;
  };

  // Auto-sync when coming back online
  useEffect(() => {
    if (!isOnline) return;
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    for (const [attemptId, answers] of Object.entries(stored)) {
      syncAnswers.mutate(
        { attemptId, answers: answers as Answer[] },
        { onSuccess: () => {
          const remaining = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
          delete remaining[attemptId];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
        }},
      );
    }
  }, [isOnline]);

  return { saveOffline, loadOffline };
}
```

### useOnlineStatus Hook

```typescript
// hooks/use-online-status.ts
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
```

---

## Feature Flags

```typescript
// lib/feature-flags.ts
const FLAGS = {
  chat: import.meta.env.VITE_FF_CHAT === 'true',
} as const;

export function isFeatureEnabled(flag: keyof typeof FLAGS): boolean {
  return FLAGS[flag];
}
```

AppRail hides the chat icon when `isFeatureEnabled('chat')` is false.

---

## Virtual Scrolling

For collection URL lists with 50+ items, use `@tanstack/react-virtual`:

```typescript
// Used in CollectionPage URL list
import { useVirtualizer } from '@tanstack/react-virtual';

// parentRef → scrollable container
// count → filteredUrls.length
// estimateSize → 64 (URL row height)
// overscan → 10
```

Only applied when URL count exceeds threshold (e.g., 30). Below that, render flat list for simplicity.

---

## Drag and Drop

For collection sidebar reorder, use `@dnd-kit/core` + `@dnd-kit/sortable`:

```typescript
// In CollectionSidebar
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

// Each collection item wrapped in useSortable()
// On drag end → call useReorderCollections mutation
// Drag handle icon visible on hover (desktop) / always visible (mobile)
```

Keyboard alternative for drag: Arrow keys to move selected item up/down when focused.

---

## New shadcn Components Needed

Install via `npx shadcn@latest add`:

| Component | Usage |
|---|---|
| `dropdown-menu` | Project dropdown, notification dropdown, user menu |
| `context-menu` | Collection right-click menu |
| `dialog` | Import dialog, delete confirmation, project settings |
| `progress` | Quiz progress bar, generation progress |
| `segmented-control` | Doc/Quiz toggle in quiz view (custom, not shadcn) |
| `badge` | Notification count on bell, URL status indicators |
| `scroll-area` | Sidebar scrollable area, notification list |
| `tabs` | Notification filter (All/Quizzes/Collections) |
| `radio-group` | Import dialog (new vs existing collection) |
| `select` | Questions per article dropdown, collection picker |
| `textarea` | Import dialog links input |
| `command` | Keyboard shortcut overlay (Cmd+K style) |

---

## New Dependencies

| Package | Purpose |
|---|---|
| `@dnd-kit/core` + `@dnd-kit/sortable` | Collection drag reorder |
| `@tanstack/react-virtual` | Virtual scrolling for large URL lists |
| `recharts` or `@visx/sparkline` | Sparkline chart in quiz history |
| `react-circular-progressbar` | Progress pie in collection header |
| `use-long-press` | Mobile long-press for context menu |

---

## i18n Keys to Add

All new UI text goes through i18next. Key namespaces:

```
nav.home, nav.history, nav.chat, nav.settings
project.dropdown, project.new, project.settings, project.delete
collection.create, collection.import, collection.rename, collection.duplicate, collection.move, collection.delete
collection.status.generating, collection.status.ready, collection.status.partial, collection.status.error
collection.pie.notStarted
url.add, url.remove, url.error, url.retry, url.duplicate, url.invalid
quiz.start, quiz.exit, quiz.complete, quiz.generating, quiz.error
quiz.shortcuts.title, quiz.shortcuts.*
quiz.explain, quiz.sourceQuote, quiz.offlineExplain
review.title
history.title, history.empty, history.guestCta, history.filter
notification.title, notification.markAllRead, notification.empty
chat.title, chat.placeholder, chat.send
onboarding.welcome, onboarding.step.*, onboarding.checklist.*
template.useTemplate, template.articles, template.questions
offline.banner, offline.synced
guest.signupBanner, guest.signupButton, guest.dismiss
```

---

## Performance Considerations

| Concern | Approach |
|---|---|
| Collection sidebar re-renders | `React.memo` on collection list items. Query key scoped to project so switching projects doesn't flash. |
| Quiz view reactivity | Quiz snapshot loaded once, stored in component state. No React Query polling during quiz. |
| Large URL lists | Virtual scrolling above 30 items. Client-side search/filter (full list loaded). |
| SSE connection | Single connection in AuthenticatedLayout. Reconnect with exponential backoff on error. |
| Dashboard stats | `staleTime: 60_000` (1 minute) on stats queries — they don't change frequently. |
| Template list | `staleTime: 300_000` (5 minutes) — templates change rarely. |
| Code splitting | Lazy-load quiz pages, history page, onboarding page. Dashboard and collection view are eager (primary flows). |

### Lazy Loading

```typescript
const QuizPage = lazy(() => import('@/pages/quiz'));
const QuizReviewPage = lazy(() => import('@/pages/quiz-review'));
const HistoryPage = lazy(() => import('@/pages/history'));
const OnboardingPage = lazy(() => import('@/pages/onboarding'));
```

Wrapped in `<Suspense fallback={<Spinner />}>` at the route level.

---

## Testing Strategy

| Layer | Tool | Coverage |
|---|---|---|
| Service modules | Vitest + MSW | Query/mutation logic, API client |
| Component hooks | Vitest + React Testing Library | useCollectionView, useQuizSession, etc. |
| Component rendering | React Testing Library | Key flows: add URL, take quiz, review |
| E2E critical paths | Playwright | Login → create collection → add URL → take quiz → review |

Priority: service modules first (cheapest to test, highest value), then component hooks, then E2E for the quiz flow.
