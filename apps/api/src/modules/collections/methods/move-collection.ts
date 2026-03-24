import { eq, and, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, projects } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { MoveCollectionRequest } from '../dto.js';

export async function moveCollection(
  userId: string,
  collectionId: string,
  input: MoveCollectionRequest,
) {
  // Verify collection ownership
  const existing = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!existing || existing.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  // Verify target project ownership
  const targetProject = await db.query.projects.findFirst({
    where: and(
      eq(projects.id, input.targetProjectId),
      eq(projects.userId, userId),
    ),
  });

  if (!targetProject) {
    throw new NotFoundException('Target project not found');
  }

  // Get sort_order in target project
  const [result] = await db
    .select({ total: count() })
    .from(collections)
    .where(eq(collections.projectId, input.targetProjectId));

  const sortOrder = result?.total ?? 0;

  const [collection] = await db
    .update(collections)
    .set({
      projectId: input.targetProjectId,
      sortOrder,
      updatedAt: new Date(),
    })
    .where(eq(collections.id, collectionId))
    .returning();

  return collection;
}
