import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { projects } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function deleteProject(userId: string, projectId: string) {
  const [project] = await db
    .delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .returning();

  if (!project) {
    throw new NotFoundException('Project not found');
  }

  return project;
}
