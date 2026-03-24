import { eq, and, asc } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, projects } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function listCollections(userId: string, projectId: string) {
  // Verify project ownership
  const project = await db.query.projects.findFirst({
    where: and(eq(projects.id, projectId), eq(projects.userId, userId)),
  });

  if (!project) {
    throw new NotFoundException('Project not found');
  }

  return db
    .select()
    .from(collections)
    .where(eq(collections.projectId, projectId))
    .orderBy(asc(collections.sortOrder), asc(collections.createdAt));
}
