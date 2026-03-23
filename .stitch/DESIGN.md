# Design System: Article Quiz

## 1. Visual Theme & Atmosphere

**Vibe:** Clean, focused, and educational — a modern learning tool that feels approachable yet professional. Generous whitespace with a calm, distraction-free aesthetic. The design prioritizes readability and task focus, especially during quiz-taking where the UI strips down to essentials.

**Philosophy:** "Learn without friction." Every screen serves a clear purpose — browse collections, manage URLs, or take quizzes. The interface stays out of the way, letting content and questions take center stage.

**Platform:** Web-first, responsive (desktop + mobile). Desktop uses a persistent app rail + sidebar layout; mobile collapses to bottom tab bar + drawer navigation.

---

## 2. Color Palette & Roles

### Primary Colors
- **Deep Indigo** (`#4F46E5`) — Primary action color. Used for CTAs (Start Quiz, Add, Import), active nav indicators, progress bars, and the 3px left-border accent on selected sidebar items.
- **Indigo Light** (`#EEF2FF`) — Subtle background tint for selected/active states (sidebar item, hover states).

### Neutral Colors
- **Slate 900** (`#0F172A`) — Primary text color. Headings, body copy, quiz questions.
- **Slate 600** (`#475569`) — Secondary text. Metadata, timestamps, URL domains, question counts.
- **Slate 400** (`#94A3B8`) — Muted/placeholder text. Search inputs, empty states.
- **Slate 100** (`#F1F5F9`) — Surface color. Card backgrounds, sidebar background, input field backgrounds.
- **Slate 50** (`#F8FAFC`) — Page canvas / main content background.
- **White** (`#FFFFFF`) — Card surfaces, modal backgrounds, quiz view background.

### Semantic Colors
- **Emerald 500** (`#10B981`) — Success. Generated status (✅), correct answers, progress pie positive.
- **Amber 500** (`#F59E0B`) — Warning/Processing. Generating status (⏳), partial quiz state.
- **Rose 500** (`#F43F5E`) — Error/Destructive. Failed status (❌), incorrect answers, delete actions.
- **Sky 500** (`#0EA5E9`) — Informational. Links, source references, notification badges.

### Quiz-Specific Colors
- **Correct Answer Background** (`#ECFDF5`) — Light emerald wash behind correct answer option.
- **Incorrect Answer Background** (`#FFF1F2`) — Light rose wash behind incorrect answer option.
- **Progress Bar Track** (`#E2E8F0`) — Unfilled portion of quiz progress bar.
- **Progress Bar Fill** (`#4F46E5`) — Filled portion (uses primary indigo).

---

## 3. Typography Rules

- **Font Family:** System font stack — `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Clean, modern, highly readable.
- **Monospace (code/URLs):** `"JetBrains Mono", "Fira Code", monospace` — for URL display in collection view.

### Scale
| Role | Size | Weight | Usage |
|:---|:---|:---|:---|
| Page Title | 24px (1.5rem) | 700 (Bold) | Collection name, "Quiz History", "Welcome, John" |
| Section Heading | 18px (1.125rem) | 600 (Semibold) | "Getting Started", quiz question text |
| Body | 16px (1rem) | 400 (Regular) | URL list items, descriptions, quiz options |
| Caption / Meta | 14px (0.875rem) | 400 (Regular) | Timestamps, status labels, "5 links · 23 questions" |
| Small Label | 12px (0.75rem) | 500 (Medium) | Badge text, tab bar labels, notification counts |

### Quiz Question Typography
- Question text: 18px, semibold, Slate 900
- Answer options: 16px, regular, Slate 900 — with hover highlight
- Explanation text: 14px, regular, Slate 600
- Source quote: 14px, italic, Slate 600, left-bordered with 2px Indigo accent

---

## 4. Component Stylings

### Buttons
- **Primary (CTA):** Deep Indigo (`#4F46E5`) fill, white text, gently rounded (`rounded-lg`, 8px), whisper-soft shadow. Hover: slightly darker (`#4338CA`). Used for: Start Quiz, Add, Import, Sign Up.
- **Secondary:** White fill, Indigo border, Indigo text, gently rounded. Used for: Cancel, Back to Collection, Review Answers.
- **Ghost/Text:** No background, Indigo text, underline on hover. Used for: inline links, [retry], [Undo].
- **Destructive:** Rose 500 fill, white text. Used for: Delete confirmation only.
- **Icon Button:** 36px square, rounded-lg, transparent background, Slate 600 icon. Hover: Slate 100 background. Used for: [x] remove, [✏️] edit, quiz header icons ([🔗] [?] [⛶]).
- **Disabled state:** 50% opacity, no pointer events.

### Containers & Cards
- **Cards:** White background, gently rounded (`rounded-xl`, 12px), whisper-soft shadow (`shadow-sm`), 1px Slate 200 border. Used for: stat cards on dashboard, template cards, history entries.
- **Sidebar:** Slate 100 background, no shadow, right border 1px Slate 200. Width: ~240px desktop.
- **App Rail:** Slate 900 (dark) background, white/Slate 400 icons. Width: 48px. Active icon: Indigo accent background pill.
- **Modals:** White background, rounded-xl, floating shadow (`shadow-xl`), dark scrim overlay (`bg-black/50`).

### Selected / Active States
- **Sidebar item (selected):** 3px left border Deep Indigo + Indigo Light (`#EEF2FF`) background tint.
- **Sidebar item (hover):** Slate 100 background tint.
- **Quiz option (hover):** Slate 100 background.
- **Quiz option (selected, pre-submit):** Indigo Light background + 2px Indigo border.
- **Quiz option (correct):** Emerald background wash + Emerald border + checkmark icon.
- **Quiz option (incorrect):** Rose background wash + Rose border + X icon.

### Forms & Inputs
- **Text Input:** White background, 1px Slate 300 border, gently rounded (`rounded-lg`), 40px height. Focus: 2px Indigo ring. Placeholder: Slate 400.
- **Dropdown/Select:** Same as text input, with chevron icon right-aligned.
- **Search Input:** Slate 100 background, no border, rounded-lg, magnifying glass icon left-aligned. Subtle, non-intrusive.
- **Radio Buttons (Quiz):** Custom styled — 20px circles, Slate 300 border, Indigo fill when selected.

### Progress & Status Indicators
- **Progress Pie (Collection):** 64px diameter, stroke-based ring. Indigo fill for percentage, Slate 200 for remainder. Dashed outline for "Not started" state.
- **Progress Bar (Quiz):** Full-width, 4px height, rounded-full. Indigo fill, Slate 200 track.
- **Status Icons:** ✅ Emerald circle-check, ⏳ Amber spinner, ❌ Rose circle-x. Inline with URL items.
- **Trend Arrow:** ↑ Emerald, ↓ Rose, → Slate 400. Next to progress pie percentage.

### Notifications
- **Notification Badge:** Rose 500 dot (8px), positioned top-right on bell icon.
- **Notification Item:** White background, left Indigo dot (8px) for unread, Slate 600 text. Grouped by time with Slate 400 section headers.

### Toast Notifications
- Bottom-center positioned, auto-dismiss after 5 seconds. Rounded-lg, whisper-soft shadow. White background, Slate 900 text, optional [Undo] link in Indigo.

---

## 5. Layout Principles

### Spacing System
Based on a 4px grid: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80`.
- **Component internal padding:** 16px (cards, inputs, sidebar items).
- **Section spacing:** 24–32px between major sections.
- **Page padding:** 32px desktop, 16px mobile.

### Grid & Structure
- **Desktop Shell:** 48px app rail (far left) + ~240px sidebar + fluid main content. Top bar spans sidebar + main content.
- **Mobile Shell:** Full-width main content + 56px bottom tab bar. Sidebar opens as drawer overlay.
- **Main Content Max-Width:** 800px for reading/quiz content, centered. Collection view and quiz view use this constraint.
- **Dashboard Grid:** 3-column grid for stat cards, 2-column for template cards. Responsive: stacks on mobile.

### Quiz Mode Layout
- **Full viewport takeover.** App rail, sidebar, top bar, bottom tab bar all hidden.
- **Quiz header:** Sticky top, 56px height, contains exit button + title + action icons + progress bar.
- **Question area:** Centered, max-width 640px, generous vertical padding (64px top).
- **Bottom toolbar:** Sticky bottom, 56px height, prev/next buttons right-aligned.

### Whitespace Strategy
- Generous breathing room between sections — the app should feel "airy" not "dense."
- Quiz view is intentionally sparse: one question visible at a time, large tap targets for options.
- Collection view uses tight vertical spacing for URL list items (compact but scannable).

### Responsive Breakpoints
| Breakpoint | Layout |
|:---|:---|
| ≥1024px (lg) | Full shell: app rail + sidebar + main content |
| 768–1023px (md) | App rail + main content (sidebar collapsed, hamburger to open) |
| <768px (sm) | Mobile: bottom tab bar + full-width content + drawer sidebar |

---

## 6. Motion & Interaction

- **Transitions:** 150ms ease-out for hover states, 200ms for panel open/close.
- **Sidebar drawer (mobile):** Slide-in from left, 250ms, with scrim fade-in.
- **Chat panel (desktop):** Slide-in from right, 250ms.
- **Toast notifications:** Fade-in + slide-up from bottom, 200ms.
- **Quiz answer feedback:** 300ms delay before showing correct/incorrect state — brief enough to feel responsive but creates a "reveal" moment.
- **No bouncy or elastic animations.** Keep motion functional and understated.

---

## 7. Iconography

- **Icon Set:** Lucide Icons (consistent stroke-width, clean geometric style).
- **Icon Size:** 20px default, 24px for app rail/tab bar.
- **Icon Color:** Slate 600 default, Indigo when active, White on dark backgrounds (app rail).
- **App Rail Icons:** Home (house), History (clock), Chat (message-circle), Settings (cog). Bottom: Bell (bell), Avatar (user-circle).
- **Action Icons:** Add (+), Import (upload), Remove (x), Edit (pencil), Search (search), Source link (external-link), Fullscreen (maximize), Help/Shortcuts (?).
