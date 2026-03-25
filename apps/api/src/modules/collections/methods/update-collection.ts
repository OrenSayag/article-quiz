import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, projects } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { UpdateCollectionRequest } from '../dto.js';

export async function updateCollection(
  userId: string,
  collectionId: string,
  input: UpdateCollectionRequest,
) {
  // Verify ownership via project join
  const existing = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!existing || existing.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.name !== undefined) updates.name = input.name;
  if (input.questionsPerArticle !== undefined)
    updates.questionsPerArticle = input.questionsPerArticle;
  if (input.difficulty !== undefined) updates.difficulty = input.difficulty;

  const [collection] = await db
    .update(collections)
    .set(updates)
    .where(eq(collections.id, collectionId))
    .returning();

  return collection;
}
