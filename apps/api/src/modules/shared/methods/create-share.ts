import { nanoid } from 'nanoid';
import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, sharedQuizzes } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import { fetchCollectionQuestions } from '../../../services/collection-questions.js';

export async function createShare(userId: string, collectionId: string, frontendUrl: string, collectionUrlId?: string) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  if (!collectionUrlId) {
    const existing = await db.query.sharedQuizzes.findFirst({
      where: and(
        eq(sharedQuizzes.collectionId, collectionId),
        eq(sharedQuizzes.isActive, true),
      ),
    });

    if (existing) {
      return {
        shareToken: existing.shareToken,
        shareUrl: `${frontendUrl}/quiz/s/${existing.shareToken}`,
      };
    }
  }

  const { questions } = await fetchCollectionQuestions(
    collectionId,
    collection.questionsPerArticle,
    collectionUrlId,
  );

  const shareToken = nanoid(10);

  await db.insert(sharedQuizzes).values({
    collectionId,
    sharedBy: userId,
    shareToken,
    title: collection.name,
    questionsSnapshot: questions,
    difficulty: collection.difficulty,
  });

  return {
    shareToken,
    shareUrl: `${frontendUrl}/quiz/s/${shareToken}`,
  };
}
