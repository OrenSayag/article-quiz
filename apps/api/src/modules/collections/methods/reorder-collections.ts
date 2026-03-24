import { eq, and, asc } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, projects } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { ReorderCollectionsRequest } from '../dto.js';

export async function reorderCollections(
  userId: string,
  input: ReorderCollectionsRequest,
) {
  // Verify project ownership
  const project = await db.query.projects.findFirst({
    where: and(eq(projects.id, input.projectId), eq(projects.userId, userId)),
  });

  if (!project) {
    throw new NotFoundException('Project not found');
  }

  // Update sort_order for each collection
  await db.transaction(async (tx) => {
    for (let i = 0; i < input.orderedIds.length; i++) {
      await tx
        .update(collections)
        .set({ sortOrder: i, updatedAt: new Date() })
        .where(
          and(
            eq(collections.id, input.orderedIds[i]),
            eq(collections.projectId, input.projectId),
          ),
        );
    }
  });

  return db
    .select()
    .from(collections)
    .where(eq(collections.projectId, input.projectId))
    .orderBy(asc(collections.sortOrder), asc(collections.createdAt));
}
