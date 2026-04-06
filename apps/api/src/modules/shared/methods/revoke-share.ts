import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, sharedQuizzes } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function revokeShare(userId: string, collectionId: string) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  await db
    .update(sharedQuizzes)
    .set({ isActive: false })
    .where(
      and(
        eq(sharedQuizzes.collectionId, collectionId),
        eq(sharedQuizzes.isActive, true),
      ),
    );

  return { revoked: true };
}
