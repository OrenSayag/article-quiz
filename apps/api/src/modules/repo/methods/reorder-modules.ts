import { eq, inArray } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, repoModules } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function reorderModules(
  userId: string,
  collectionId: string,
  orderedIds: string[],
) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: { columns: { userId: true } } },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  if (!collection.repoId) {
    throw new NotFoundException('No repo linked to this collection');
  }

  // Verify all IDs belong to this repo
  const modules = await db.query.repoModules.findMany({
    where: eq(repoModules.repoId, collection.repoId),
    columns: { id: true },
  });

  const validIds = new Set(modules.map((m) => m.id));
  for (const id of orderedIds) {
    if (!validIds.has(id)) {
      throw new NotFoundException(`Module ${id} not found in this repo`);
    }
  }

  // Update sort orders
  await Promise.all(
    orderedIds.map((id, index) =>
      db.update(repoModules).set({ sortOrder: index }).where(eq(repoModules.id, id)),
    ),
  );

  return { success: true };
}
