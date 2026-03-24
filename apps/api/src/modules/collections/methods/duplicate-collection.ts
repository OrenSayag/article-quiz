import { eq, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, collectionUrls } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function duplicateCollection(
  userId: string,
  collectionId: string,
) {
  // Verify ownership via project join
  const existing = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!existing || existing.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  // Get max sort_order
  const [result] = await db
    .select({ total: count() })
    .from(collections)
    .where(eq(collections.projectId, existing.projectId));

  const sortOrder = result?.total ?? 0;

  // Create duplicate collection
  const [duplicate] = await db
    .insert(collections)
    .values({
      projectId: existing.projectId,
      name: `${existing.name} (copy)`,
      questionsPerArticle: existing.questionsPerArticle,
      sortOrder,
    })
    .returning();

  // Copy URLs
  const urls = await db
    .select()
    .from(collectionUrls)
    .where(eq(collectionUrls.collectionId, collectionId));

  if (urls.length > 0) {
    await db.insert(collectionUrls).values(
      urls.map((u) => ({
        collectionId: duplicate.id,
        url: u.url,
        title: u.title,
        status: u.status,
        errorMessage: u.errorMessage,
        articleMarkdown: u.articleMarkdown,
      })),
    );
  }

  return duplicate;
}
