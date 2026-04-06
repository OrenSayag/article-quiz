import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, sharedQuizzes } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { SharedQuestion } from '../dto.js';

export async function getShareInfo(userId: string, collectionId: string) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  const shared = await db.query.sharedQuizzes.findFirst({
    where: and(
      eq(sharedQuizzes.collectionId, collectionId),
      eq(sharedQuizzes.isActive, true),
    ),
  });

  if (!shared) {
    throw new NotFoundException('No active share link');
  }

  const questions = shared.questionsSnapshot as SharedQuestion[];

  return {
    shareToken: shared.shareToken,
    isActive: shared.isActive,
    createdAt: shared.createdAt?.toISOString() ?? new Date().toISOString(),
    title: shared.title,
    questionCount: questions.length,
    difficulty: shared.difficulty,
  };
}
