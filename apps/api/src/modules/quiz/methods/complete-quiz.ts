import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { quizAttempts } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { Answer } from '../dto.js';

export async function completeQuiz(userId: string, attemptId: string) {
  const attempt = await db.query.quizAttempts.findFirst({
    where: eq(quizAttempts.id, attemptId),
  });

  if (!attempt || attempt.userId !== userId) {
    throw new NotFoundException('Attempt not found');
  }

  if (attempt.status !== 'in_progress') {
    throw new NotFoundException('Attempt is not in progress');
  }

  const answers = attempt.answers as Answer[];
  const score = answers.filter((a) => a.correct).length;

  const [updated] = await db
    .update(quizAttempts)
    .set({
      status: 'completed',
      score,
      completedAt: new Date(),
    })
    .where(eq(quizAttempts.id, attemptId))
    .returning();

  return updated;
}
