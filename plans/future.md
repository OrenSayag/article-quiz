# Future Features

## Book Quizzes

Upload a zip of PDF scans or ebook formats (epub, mobi, etc.) and the app will generate quizzes from the content.

- **Input**: zip of PDF scans, or ebook files (epub, mobi, etc.)
- **Classification**: the app will parse and classify the book structure (chapters, sections, page ranges)
- **Quiz generation modes**:
  - Per chapter
  - Per N pages
  - Custom page range
- **Processing pipeline**: upload -> extract text (OCR for scans) -> classify structure -> generate quizzes per segment

## Single URL Quiz

Click on any URL in a collection to take a quiz on just that article instead of the full collection.

- **Entry point**: click a URL row in the collection URL list
- **Behavior**: starts a quiz using only the questions generated from that single article
- **UI**: same quiz page, scoped to one article's questions
- **Use case**: review a specific article without answering questions from the entire collection
