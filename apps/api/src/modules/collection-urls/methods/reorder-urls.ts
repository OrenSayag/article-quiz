import { eq, and, asc } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collectionUrls, collections } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function reorderUrls(
  userId: string,
  collectionId: string,
  orderedIds: string[],
) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  await db.transaction(async (tx) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await tx
        .update(collectionUrls)
        .set({ sortOrder: i })
        .where(
          and(
            eq(collectionUrls.id, orderedIds[i]),
            eq(collectionUrls.collectionId, collectionId),
          ),
        );
    }
  });

  return db.query.collectionUrls.findMany({
    where: eq(collectionUrls.collectionId, collectionId),
    orderBy: [asc(collectionUrls.sortOrder), asc(collectionUrls.addedAt)],
  });
}
