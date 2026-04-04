import { eq, and, inArray, desc } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import {
  collections,
  collectionUrls,
  quizzes,
  quizAttempts,
  repoModules,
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
    orderBy: collectionUrls.sortOrder,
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

  // Index quizzes by urlHash for ordered lookup
  const quizByHash = new Map(quizRows.map((q) => [q.urlHash, q]));

  // Look up sourceFiles for repo module URLs
  const repoModuleIds = urls
    .filter((u) => u.repoModuleId)
    .map((u) => u.repoModuleId!);

  const sourceFilesMap = new Map<string, Array<{ path: string; githubUrl: string; supported?: boolean }>>();
  if (repoModuleIds.length > 0) {
    const modules = await db.query.repoModules.findMany({
      where: inArray(repoModules.id, repoModuleIds),
      columns: { id: true, sourceFiles: true },
    });
    for (const m of modules) {
      sourceFilesMap.set(m.id, m.sourceFiles as Array<{ path: string; githubUrl: string; supported?: boolean }>);
    }
  }

  // Build questions in URL order (collection_urls insertion order)
  const allQuestions: QuestionSnapshot[] = [];
  for (const u of urls) {
    const quiz = quizByHash.get(hashUrl(u.url));
    if (!quiz) continue;
    const sf = u.repoModuleId ? sourceFilesMap.get(u.repoModuleId) : undefined;
    for (const q of quiz.questions) {
      allQuestions.push({
        id: q.id,
        text: q.text,
        options: q.options as string[],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        sourceQuote: q.sourceQuote,
        sourceUrl: q.sourceUrl,
        ...(sf ? { sourceFiles: sf } : {}),
        ...(u.title ? { urlTitle: u.title } : {}),
      });
    }
  }

  // Shuffle answer options within each question (not question order)
  const questionsWithShuffledOptions = allQuestions.map((q) => {
    const indexedOptions = q.options.map((opt, i) => ({ opt, wasCorrect: i === q.correctIndex }));
    const shuffled = shuffleArray(indexedOptions);
    return {
      ...q,
      options: shuffled.map((o) => o.opt),
      correctIndex: shuffled.findIndex((o) => o.wasCorrect),
    };
  });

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
      questionsSnapshot: questionsWithShuffledOptions,
      answers: [],
      total: questionsWithShuffledOptions.length,
      status: 'in_progress',
    })
    .returning();

  return { attempt, articles };
}
