import { eq, and, sql, count, countDistinct } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { quizAttempts, collections } from '../../../db/schema.js';

export async function getStats(userId: string) {
  const [result] = await db
    .select({
      quizzesTaken: count(),
      averageScore: sql<number | null>`
        avg(${quizAttempts.score}::float / ${quizAttempts.total})
      `,
    })
    .from(quizAttempts)
    .where(
      and(
        eq(quizAttempts.userId, userId),
        eq(quizAttempts.status, 'completed'),
      ),
    );

  const [collectionResult] = await db
    .select({ collectionCount: countDistinct(collections.id) })
    .from(collections)
    .innerJoin(
      quizAttempts,
      and(
        eq(quizAttempts.collectionId, collections.id),
        eq(quizAttempts.userId, userId),
        eq(quizAttempts.status, 'completed'),
      ),
    );

  const averageScore = result.averageScore !== null
    ? Math.round(Number(result.averageScore) * 100)
    : null;

  return {
    quizzesTaken: result.quizzesTaken,
    averageScore,
    collectionCount: collectionResult.collectionCount,
  };
}
