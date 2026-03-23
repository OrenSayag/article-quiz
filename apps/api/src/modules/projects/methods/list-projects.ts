import { eq, desc } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { projects } from '../../../db/schema.js';

export async function listProjects(userId: string) {
  return db
    .select()
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.createdAt));
}
