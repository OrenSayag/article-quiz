import { db } from '../../../db/index.js';
import { projects } from '../../../db/schema.js';
import type { CreateProjectRequest } from '../dto.js';

export async function createProject(userId: string, input: CreateProjectRequest) {
  const [project] = await db
    .insert(projects)
    .values({
      userId,
      name: input.name,
    })
    .returning();

  return project;
}
