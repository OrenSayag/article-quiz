import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { quizAttempts, users } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { QuestionSnapshot } from '../dto.js';

export async function getAttempt(userId: string, attemptId: string) {
  const attempt = await db.query.quizAttempts.findFirst({
    where: eq(quizAttempts.id, attemptId),
    with: { deepExplanations: true },
  });

  if (!attempt || attempt.userId !== userId) {
    throw new NotFoundException('Attempt not found');
  }

  const deepExplanationMap = new Map<string, string>();
  for (const de of attempt.deepExplanations) {
    deepExplanationMap.set(de.questionId, de.explanation);
  }

  const snapshot = attempt.questionsSnapshot as QuestionSnapshot[];
  const questionsWithDeepExplanations = snapshot.map((q) => ({
    ...q,
    deepExplanation: deepExplanationMap.get(q.id) ?? null,
  }));

  // Mark user as having reviewed (for onboarding)
  db.update(users)
    .set({ hasReviewed: true })
    .where(eq(users.id, userId))
    .catch(() => {});

  return {
    ...attempt,
    questionsSnapshot: questionsWithDeepExplanations,
  };
}
