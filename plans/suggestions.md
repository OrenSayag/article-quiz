# Suggestions — Article Quiz

Ideas worth considering, ordered by effort/impact for a lean start.

---

## High Impact, Low Effort

### 1. Auto-generate on URL add
Skip the manual "Generate" step. When a user adds a URL, immediately kick off Jina fetch + quiz generation in the background. The URL status transitions automatically: `not_generated → processing → generated`. Users just add URLs and come back to ready quizzes.

### 2. Paste-multiple URLs
Let users paste a block of URLs (one per line) into the add input. Batch-add saves time when someone has a reading list from a course or newsletter.

### 3. Quiz question count setting per playlist
Simple number input (default 5 per article). Some articles are long and deserve 10 questions, some short ones need only 3. Keep it at the playlist level to avoid per-URL config overhead.

### 4. "Explain" button on wrong answers
After answering incorrectly, show a button that gives a deeper AI explanation citing the exact passage from the article. Cheap to implement since you already have the article markdown — just one more Claude call with the question + article context.

---

## High Impact, Medium Effort

### 5. Browser extension / bookmarklet
A "Add to Article Quiz" browser button. Click it on any page → picks the current URL → shows a dropdown of playlists to add it to. This removes the friction of copy-pasting URLs entirely.

### 6. Smart quiz modes
Beyond basic multiple choice:
- **Review mode** — only questions you got wrong last time
- **Speed round** — timed, 10 seconds per question
- **Mixed playlist** — randomly pull questions across all playlists

These are just different filters/orderings of existing quiz data, so the backend work is minimal.

### 7. RSS / newsletter integration
Paste an RSS feed URL instead of individual articles. The app fetches the feed, shows recent items, and lets users cherry-pick which ones to add. Useful for people who follow blogs and want quizzes on new posts.

---

## Worth Thinking About Early

### 8. Question quality feedback
Add thumbs up/down on individual questions. This gives you data to improve prompts and eventually fine-tune. Even without acting on it immediately, collecting this data early is valuable.

### 9. Progress tracking (lightweight)
A simple "X quizzes taken, Y% average score" on the dashboard. No fancy charts — just enough to give users a sense of progress. The data already exists from quiz attempts.

### 10. Playlist templates
Pre-built playlists for common topics (React, System Design, CSS, etc.) that users can clone with one click. Great for onboarding — new users immediately have something to quiz on instead of starting from zero.

---

## Chat-Specific Ideas

### 11. "Quiz me on..." command
In the chat, type "quiz me on React hooks" and the AI picks questions from relevant playlists (or generates on the fly). No need to navigate to a specific playlist — conversational quizzing.

### 12. Article summarization in chat
When adding a URL via chat, show a brief AI summary of the article before adding it. Helps users decide if the article is worth adding without leaving the app.

---

## Things to NOT Build Yet

- **User profiles / social features** — focus on single-user utility first
- **Spaced repetition algorithm** — adds complexity, wait until you have usage data showing people actually retake quizzes
- **Custom question types** (fill-in-the-blank, etc.) — multiple choice is sufficient for MVP
- **Offline mode** — premature optimization
- **Team/org features** — validate individual use case first
