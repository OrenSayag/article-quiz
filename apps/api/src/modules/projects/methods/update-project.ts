import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { projects } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { UpdateProjectRequest } from '../dto.js';

export async function updateProject(
  userId: string,
  projectId: string,
  input: UpdateProjectRequest,
) {
  const [project] = await db
    .update(projects)
    .set({
      name: input.name,
      updatedAt: new Date(),
    })
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .returning();

  if (!project) {
    throw new NotFoundException('Project not found');
  }

  return project;
}
