import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, quizAttempts } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import { fetchCollectionQuestions } from '../../../services/collection-questions.js';

export async function startQuiz(userId: string, collectionId: string) {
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

  const { questions, urls } = await fetchCollectionQuestions(
    collectionId,
    collection.questionsPerArticle,
  );

  const articles: Record<string, { title: string | null; markdown: string | null }> = {};
  for (const u of urls) {
    articles[u.url] = { title: u.title, markdown: u.articleMarkdown };
  }

  const [attempt] = await db
    .insert(quizAttempts)
    .values({
      userId,
      collectionId,
      questionsSnapshot: questions,
      answers: [],
      total: questions.length,
      status: 'in_progress',
    })
    .returning();

  return { attempt, articles };
}
