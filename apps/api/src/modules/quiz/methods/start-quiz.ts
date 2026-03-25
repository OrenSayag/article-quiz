import { eq, and, inArray } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import {
  collections,
  collectionUrls,
  quizzes,
  quizAttempts,
} from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import { hashUrl } from '../../../utils/url-hash.js';
import type { QuestionSnapshot } from '../dto.js';

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export async function startQuiz(userId: string, collectionId: string) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  const urls = await db.query.collectionUrls.findMany({
    where: and(
      eq(collectionUrls.collectionId, collectionId),
      eq(collectionUrls.status, 'generated'),
    ),
  });

  if (urls.length === 0) {
    throw new NotFoundException('No generated questions available for this collection');
  }

  const hashes = urls.map((u) => hashUrl(u.url));

  const quizRows = await db.query.quizzes.findMany({
    where: and(
      inArray(quizzes.urlHash, hashes),
      eq(quizzes.questionsPerArticle, collection.questionsPerArticle),
    ),
    with: { questions: true },
  });

  if (quizRows.length === 0) {
    throw new NotFoundException('No generated questions available for this collection');
  }

  // Build url-to-hash lookup for matching questions to source URLs
  const hashToUrl = new Map<string, string>();
  for (const u of urls) {
    hashToUrl.set(hashUrl(u.url), u.url);
  }

  const allQuestions: QuestionSnapshot[] = [];
  for (const quiz of quizRows) {
    const sourceUrl = hashToUrl.get(quiz.urlHash) ?? quiz.url;
    for (const q of quiz.questions) {
      allQuestions.push({
        id: q.id,
        text: q.text,
        options: q.options as string[],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        sourceQuote: q.sourceQuote,
        sourceUrl,
      });
    }
  }

  const shuffledQuestions = shuffleArray(allQuestions);

  // Build articles map for doc view
  const articles: Record<string, { title: string | null; markdown: string | null }> = {};
  for (const u of urls) {
    articles[u.url] = { title: u.title, markdown: u.articleMarkdown };
  }

  const [attempt] = await db
    .insert(quizAttempts)
    .values({
      userId,
      collectionId,
      questionsSnapshot: shuffledQuestions,
      answers: [],
      total: shuffledQuestions.length,
      status: 'in_progress',
    })
    .returning();

  return { attempt, articles };
}
