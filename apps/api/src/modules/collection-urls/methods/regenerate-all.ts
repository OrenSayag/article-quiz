import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collectionUrls, collections } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function regenerateAll(userId: string, collectionId: string) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  await db
    .update(collectionUrls)
    .set({ status: 'processing', errorMessage: null })
    .where(eq(collectionUrls.collectionId, collectionId));

  const urls = await db.query.collectionUrls.findMany({
    where: eq(collectionUrls.collectionId, collectionId),
    orderBy: collectionUrls.addedAt,
  });

  return {
    urls,
    questionsPerArticle: collection.questionsPerArticle,
    difficulty: collection.difficulty,
  };
}
