import { eq, and, desc } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { quizAttempts } from '../../../db/schema.js';

interface AttemptSummary {
  id: string;
  collectionId: string;
  collectionName: string;
  projectId: string;
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
  collectionUrlTitle: string | null;
}

interface HistoryGroup {
  collectionId: string;
  collectionName: string;
  projectId: string;
  attempts: AttemptSummary[];
}

export async function listHistory(userId: string, collectionId?: string) {
  const conditions = [
    eq(quizAttempts.userId, userId),
    eq(quizAttempts.status, 'completed'),
  ];

  if (collectionId) {
    conditions.push(eq(quizAttempts.collectionId, collectionId));
  }

  const attempts = await db.query.quizAttempts.findMany({
    where: and(...conditions),
    with: { collection: true, collectionUrl: true },
    orderBy: desc(quizAttempts.completedAt),
  });

  const groupMap = new Map<string, HistoryGroup>();

  for (const attempt of attempts) {
    if (attempt.score === null || !attempt.completedAt) continue;

    const summary: AttemptSummary = {
      id: attempt.id,
      collectionId: attempt.collectionId,
      collectionName: attempt.collection.name,
      projectId: attempt.collection.projectId,
      score: attempt.score,
      total: attempt.total,
      percentage: Math.round((attempt.score / attempt.total) * 100),
      completedAt: attempt.completedAt.toISOString(),
      collectionUrlTitle: attempt.collectionUrl?.title ?? null,
    };

    const group = groupMap.get(attempt.collectionId);
    if (group) {
      group.attempts.push(summary);
    } else {
      groupMap.set(attempt.collectionId, {
        collectionId: attempt.collectionId,
        collectionName: attempt.collection.name,
        projectId: attempt.collection.projectId,
        attempts: [summary],
      });
    }
  }

  return { groups: Array.from(groupMap.values()) };
}
