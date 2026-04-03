import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, repoModules } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function deleteModule(
  userId: string,
  collectionId: string,
  moduleId: string,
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

  const module = await db.query.repoModules.findFirst({
    where: and(
      eq(repoModules.id, moduleId),
      eq(repoModules.repoId, collection.repoId),
    ),
  });

  if (!module) {
    throw new NotFoundException('Module not found');
  }

  await db.delete(repoModules).where(eq(repoModules.id, moduleId));

  return { success: true };
}
