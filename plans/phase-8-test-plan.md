# Phase 8 — Offline Quiz Resilience: Test Plan

## Prerequisites

- Start `pnpm dev:api` + `pnpm dev:ui`
- Have a collection with generated quizzes (at least 4-5 questions)
- Open DevTools > Application > Local Storage to observe `quiz_progress_*` keys
- Open DevTools > Network tab (to toggle offline mode)

---

## 1. Online answer persistence (localStorage save)

1. Start a quiz on any collection
2. Answer 2-3 questions
3. Open DevTools > Application > Local Storage
4. Verify a `quiz_progress_<collectionId>` key exists
5. Inspect the value — should contain `attempt`, `answers` array with results, and `currentIndex`

**Expected:** Progress is saved to localStorage after each answer.

---

## 2. Refresh recovery (localStorage restore)

1. Start a quiz, answer 2-3 questions
2. Note which question you're on and which answers you gave
3. **Refresh the page** (F5 / Cmd+R)
4. Quiz should restore immediately (no loading spinner for "starting quiz")
5. You should be on the same question index
6. Previous answers should show correct/incorrect feedback
7. Navigate back to earlier questions — answers should be visible

**Expected:** Full progress restored from localStorage. No new quiz attempt created on server.

---

## 3. Offline answer submission

1. Start a quiz, answer 1-2 questions normally (online)
2. Open DevTools > Network > check **Offline** checkbox
3. Answer another question
4. Verify:
   - Selected option is highlighted in **yellow** with a wifi-off icon
   - A muted banner appears below options: "Answer saved locally..."
   - An info toast shows: "Answer saved locally..."
5. Answer one more question while still offline — same behavior
6. Navigate between questions — offline answers persist with yellow styling

**Expected:** Answers are queued locally with clear visual indication.

---

## 4. Reconnection sync

1. Continue from test 3 (have 1-2 offline answers pending)
2. Uncheck **Offline** in DevTools Network tab
3. Verify:
   - A success toast appears: "Back online — progress synced"
   - The yellow-highlighted answers update to show correct/incorrect feedback (green/red)
   - The wifi-off icons disappear

**Expected:** Pending answers are synced to server and UI updates with real feedback.

---

## 5. Deep Explain offline

1. Start a quiz (online), answer a question **incorrectly**
2. See the "Explain More" button in the answer feedback
3. Go offline (DevTools > Network > Offline)
4. Click "Explain More"
5. A warning toast should appear: "Deep explanations are unavailable offline"
6. The button should not show a loading state

**Expected:** Graceful degradation — no failed network request, clear message.

---

## 6. Offline banner in AppShell

1. Navigate to dashboard or collection page (not quiz)
2. Go offline (DevTools > Network > Offline)
3. A yellow banner should appear at the top of the page with wifi-off icon: "You're offline..."
4. Go back online
5. Banner disappears
6. A success toast appears: "Back online — progress synced"

**Expected:** Global offline indicator visible across all app pages.

---

## 7. Quiz completion clears localStorage

1. Start a quiz, answer all questions
2. Verify `quiz_progress_<collectionId>` exists in localStorage
3. Click "Complete Quiz"
4. Check localStorage — the key should be **gone**

**Expected:** Completed quizzes don't leave stale progress in localStorage.

---

## 8. Sync endpoint (API-level)

```bash
# 1. Start a quiz via the UI, note the attemptId from localStorage or network tab
# 2. Call sync directly:
curl -X PATCH http://localhost:3000/api/quiz-attempts/<attemptId>/sync \
  -H 'Content-Type: application/json' \
  -b '<session-cookie>' \
  -d '{"answers": [{"questionId": "<qid>", "selectedIndex": 1}]}'
```

**Expected:** Returns `{ "synced": 1, "answers": [{ questionId, selectedIndex, correct, correctIndex, explanation, sourceQuote }] }`

### Idempotency test

Call the same sync request again with the same questionId.

**Expected:** Returns the same answer data with `"synced": 0` (already answered server-side).

---

## 9. Edge cases

| Scenario | Steps | Expected |
|---|---|---|
| Refresh while offline | Answer offline, refresh page | Progress restored from localStorage, yellow pending state shown |
| Start new quiz after completing | Complete quiz, start quiz on same collection | Fresh quiz starts (no stale restore) |
| Multiple collections | Have progress in collection A, start quiz in collection B | Each collection has independent localStorage key |
| Complete with pending answers | Answer offline, go online, wait for sync, then complete | Sync happens first, then complete succeeds |
| Browser tab close + reopen | Answer 3 questions, close tab, reopen quiz URL | Progress restored from localStorage |
