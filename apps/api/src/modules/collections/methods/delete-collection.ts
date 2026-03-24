import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function deleteCollection(userId: string, collectionId: string) {
  // Verify ownership via project join
  const existing = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!existing || existing.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  const [collection] = await db
    .delete(collections)
    .where(eq(collections.id, collectionId))
    .returning();

  return collection;
}
