import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collectionUrls, collections } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function removeUrl(userId: string, urlId: string) {
  const urlRow = await db.query.collectionUrls.findFirst({
    where: eq(collectionUrls.id, urlId),
    with: { collection: { with: { project: true } } },
  });

  if (!urlRow || urlRow.collection.project.userId !== userId) {
    throw new NotFoundException('URL not found');
  }

  const [deleted] = await db
    .delete(collectionUrls)
    .where(eq(collectionUrls.id, urlId))
    .returning();

  return deleted;
}
