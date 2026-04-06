import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { sharedQuizzes } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { SharedQuestion } from '../dto.js';

export async function getSharedQuiz(token: string) {
  const shared = await db.query.sharedQuizzes.findFirst({
    where: eq(sharedQuizzes.shareToken, token),
  });

  if (!shared || !shared.isActive) {
    throw new NotFoundException('Quiz not found or link has been revoked');
  }

  if (shared.expiresAt && shared.expiresAt < new Date()) {
    throw new NotFoundException('This share link has expired');
  }

  const questions = shared.questionsSnapshot as SharedQuestion[];

  return {
    title: shared.title,
    difficulty: shared.difficulty,
    questions,
  };
}
