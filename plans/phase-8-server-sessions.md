# Phase 8 Revision — Server-Side Quiz Session Persistence

## Problem

The current implementation stores quiz progress in localStorage keyed by collectionId. This has issues:
- Doesn't survive device switches
- Stale progress persists after tab close — user returns and sees old answers
- localStorage is an unreliable source of truth

## Design

**Server owns quiz state. localStorage is only an offline write buffer.**

The `quiz_attempts` table already persists `in_progress` attempts with their answers. The missing piece is a way to **check for and resume** an existing session instead of always creating a new one.

### User Flow

```
User clicks "Start Quiz"
        │
        ▼
  GET /collections/:id/quiz/current
        │
        ├── 404: no in-progress attempt
        │     └── POST /collections/:id/quiz/start → enter quiz
        │
        └── 200: in-progress attempt found
              └── Show dialog:
                    "You have a quiz in progress (X of Y answered)"
                    [Continue]  [Start Over]
                            │           │
                            │           └── POST /collections/:id/quiz/start
                            │                 (backend abandons old attempt)
                            │                 → enter quiz
                            └── Enter quiz with existing attempt
```

### localStorage Role (reduced)

- **Save:** buffer answer submissions when offline (questionId + selectedIndex only)
- **Sync:** on reconnect, `PATCH /quiz-attempts/:id/sync` pushes buffered answers to server
- **Clear:** after successful sync
- **Never stores:** attempt data, question snapshots, current index, answer feedback

Current index is derived from `attempt.answers.length` on resume. No need to persist it.

---

## Backend Changes

### 1. New endpoint: `GET /collections/:collectionId/quiz/current`

Returns the most recent `in_progress` attempt for the user+collection, or 404.

**File:** `apps/api/src/modules/quiz/methods/get-current-attempt.ts`

```
Query: SELECT * FROM quiz_attempts
       WHERE user_id = :userId
         AND collection_id = :collectionId
         AND status = 'in_progress'
       ORDER BY started_at DESC
       LIMIT 1
```

**Response (200):** Same shape as `startQuiz` response — attempt with stripped questions (no correctIndex/explanation/sourceQuote). Plus an `answeredCount` field so the frontend can show "X of Y answered" in the dialog without leaking answer data.

**Response (404):** `{ error: "No in-progress attempt" }`

### 2. Modify `POST /collections/:collectionId/quiz/start`

Add behavior: if an `in_progress` attempt exists for this user+collection, mark it as `abandoned` (or `completed` with score=0) before creating the new one. This prevents orphaned sessions.

**File:** `apps/api/src/modules/quiz/methods/start-quiz.ts`

Add at the top of `startQuiz()`:
```ts
// Abandon any existing in-progress attempt for this collection
await db
  .update(quizAttempts)
  .set({ status: 'abandoned', completedAt: new Date() })
  .where(
    and(
      eq(quizAttempts.userId, userId),
      eq(quizAttempts.collectionId, collectionId),
      eq(quizAttempts.status, 'in_progress'),
    ),
  );
```

### 3. Schema change: add `abandoned` status

The `status` column currently allows `in_progress | completed`. Add `abandoned` as a valid value.

**Files:**
- `apps/api/src/db/schema.ts` — no change needed (status is a text column, not an enum)
- `apps/api/src/modules/quiz/dto.ts` — add `'abandoned'` to `attemptStatusSchema`
- `apps/ui/src/services/quiz/quiz-types.ts` — add `'abandoned'` to `AttemptStatus`

### 4. Update `GET /quiz-attempts/:id/quiz/current` response

Return answers with server-side feedback for already-answered questions. This lets the user resume and see their previous correct/incorrect results.

**Response shape:**
```ts
{
  id: string;
  collectionId: string;
  questionsSnapshot: SafeQuestion[];  // stripped of answers
  answeredQuestions: {                 // feedback for answered questions
    questionId: string;
    selectedIndex: number;
    correct: boolean;
    correctIndex: number;
    explanation: string;
    sourceQuote: string;
  }[];
  total: number;
  status: 'in_progress';
  startedAt: string;
}
```

This gives the frontend everything it needs to resume: the questions to display, and the feedback to show for already-answered ones.

### 5. OpenAPI + DTO

**File:** `apps/api/src/modules/quiz/dto.ts`
- Add `getCurrentAttemptResponseSchema`

**File:** `apps/api/src/modules/quiz/openapi.ts`
- Add `getCurrentAttemptRoute`

**File:** `apps/api/src/modules/quiz/index.ts`
- Wire the new route

---

## Frontend Changes

### 1. New query: `useGetCurrentAttempt`

**File:** `apps/ui/src/services/quiz/quiz-queries.ts`

```ts
export const useGetCurrentAttempt = (collectionId: string) => {
  return useQuery({
    queryKey: ['quiz-current', collectionId],
    queryFn: () => apiClient.get(`/collections/${collectionId}/quiz/current`),
    retry: false,  // 404 is expected, don't retry
  });
};
```

### 2. New component: `ResumeQuizDialog`

**File:** `apps/ui/src/components/resume-quiz-dialog.tsx`

A dialog shown when an in-progress attempt is detected:

```
┌─────────────────────────────────────┐
│  Quiz In Progress                   │
│                                     │
│  You have a quiz in progress with   │
│  5 of 12 questions answered.        │
│                                     │
│          [Start Over]  [Continue]   │
└─────────────────────────────────────┘
```

Props:
- `open: boolean`
- `answeredCount: number`
- `totalCount: number`
- `onContinue: () => void`
- `onStartOver: () => void`

### 3. Update "Start Quiz" flow in `CollectionPage`

**File:** `apps/ui/src/pages/collection.tsx`

Currently: button navigates directly to `/quiz`.

New behavior:
1. On click, call `GET /collections/:id/quiz/current`
2. If 404 → navigate to quiz page (starts fresh)
3. If 200 → show `ResumeQuizDialog`
4. "Continue" → navigate to quiz page with `?resume=true` query param
5. "Start Over" → navigate to quiz page without param (starts fresh)

### 4. Simplify `useQuizPage` hook

**File:** `apps/ui/src/pages/quiz.tsx`

Replace the current mount logic:

```
On mount:
  if URL has ?resume=true:
    GET /collections/:id/quiz/current
    Populate attempt + answersMap from response.answeredQuestions
    Set currentIndex to first unanswered question
  else:
    POST /collections/:id/quiz/start (server abandons old attempt if any)
    Start fresh
```

### 5. Simplify `useLocalQuizSync` hook

**File:** `apps/ui/src/hooks/use-local-quiz-sync.ts`

Remove all attempt/progress storage. Keep only:
- `saveOfflineAnswer(collectionId, attemptId, questionId, selectedIndex)` — appends to a small buffer
- `loadOfflineAnswers(collectionId)` — returns buffered answers
- `clearOfflineAnswers(collectionId)` — clears buffer after sync
- Auto-sync on reconnect via `PATCH /quiz-attempts/:id/sync`

### 6. Remove exit-dialog localStorage clear

**File:** `apps/ui/src/pages/quiz.tsx`

The exit dialog no longer needs to clear localStorage — there's nothing to clear. The server attempt stays `in_progress` and will be offered for resume next time.

### 7. i18n keys

**Files:** `apps/ui/src/i18n/en.ts`, `apps/ui/src/i18n/he.ts`

```
'quiz.resumeTitle': 'Quiz In Progress'
'quiz.resumeDescription': 'You have a quiz in progress with {{answered}} of {{total}} questions answered.'
'quiz.resumeContinue': 'Continue'
'quiz.resumeStartOver': 'Start Over'
```

---

## What Gets Deleted

- `saveQuizProgress()` — no longer stores attempt/answers/index
- `loadQuizProgress()` — replaced by server endpoint
- `clearQuizProgress()` from exit dialog and complete handler
- All `StoredProgress` type and related localStorage logic for full quiz state
- The `?resume=true` approach could alternatively be a route param or state — query param is simplest since it doesn't require router changes

---

## Sequence Diagrams

### Resume Flow
```
CollectionPage          API                    DB
     │                   │                      │
     │──GET /quiz/current──>                    │
     │                   │──SELECT in_progress──>│
     │                   │<──attempt + answers───│
     │<──200 + attempt───│                      │
     │                   │                      │
     │  [show dialog]    │                      │
     │  user: Continue   │                      │
     │                   │                      │
  QuizPage               │                      │
     │──GET /quiz/current──>                    │
     │<──200 + attempt───│                      │
     │  [render at Q6]   │                      │
```

### Start Over Flow
```
CollectionPage          API                    DB
     │                   │                      │
     │──GET /quiz/current──>                    │
     │<──200 (exists)────│                      │
     │                   │                      │
     │  [show dialog]    │                      │
     │  user: Start Over │                      │
     │                   │                      │
  QuizPage               │                      │
     │──POST /quiz/start───>                    │
     │                   │──UPDATE SET abandoned─>│
     │                   │──INSERT new attempt──>│
     │<──201 new attempt─│                      │
     │  [render at Q1]   │                      │
```

### Offline Flow (unchanged)
```
QuizPage (offline)      localStorage
     │                       │
     │──saveOfflineAnswer───>│  (questionId + selectedIndex)
     │                       │
     │  [goes online]        │
     │                       │
     │──loadOfflineAnswers──>│
     │<──buffered answers────│
     │                       │
     │──PATCH /sync─────────>API
     │<──synced answers──────│
     │──clearOfflineAnswers─>│
```

---

## Migration Notes

- Existing `in_progress` attempts in the DB will be offered for resume after this change. This is correct behavior — no migration needed.
- Old `quiz_progress_*` localStorage keys from the current implementation will be ignored (different key format). They can be cleaned up lazily or left to expire.
