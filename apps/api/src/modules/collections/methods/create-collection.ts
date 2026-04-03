import { eq, and, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, projects } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { CreateCollectionRequest } from '../dto.js';

export async function createCollection(
  userId: string,
  projectId: string,
  input: CreateCollectionRequest,
) {
  // Verify project ownership
  const project = await db.query.projects.findFirst({
    where: and(eq(projects.id, projectId), eq(projects.userId, userId)),
  });

  if (!project) {
    throw new NotFoundException('Project not found');
  }

  // Get max sort_order to append at end
  const [result] = await db
    .select({ total: count() })
    .from(collections)
    .where(eq(collections.projectId, projectId));

  const sortOrder = result?.total ?? 0;

  const [collection] = await db
    .insert(collections)
    .values({
      projectId,
      name: input.name,
      sourceType: input.sourceType ?? 'article',
      sortOrder,
    })
    .returning();

  return collection;
}
