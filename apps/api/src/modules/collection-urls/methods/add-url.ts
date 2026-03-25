import { eq, and, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collectionUrls, collections, projects } from '../../../db/schema.js';
import { NotFoundException, ConflictException } from '../../../utils/exceptions.js';
import { normalizeUrl } from '../../../utils/url-hash.js';

export async function addUrl(userId: string, collectionId: string, rawUrl: string) {
  // Verify ownership
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  const url = normalizeUrl(rawUrl);

  // Check for duplicate
  const existing = await db.query.collectionUrls.findFirst({
    where: and(
      eq(collectionUrls.collectionId, collectionId),
      eq(collectionUrls.url, url),
    ),
  });

  if (existing) {
    throw new ConflictException('URL already exists in this collection');
  }

  const [{ total }] = await db
    .select({ total: count() })
    .from(collectionUrls)
    .where(eq(collectionUrls.collectionId, collectionId));

  const [inserted] = await db
    .insert(collectionUrls)
    .values({
      collectionId,
      url,
      status: 'processing',
      sortOrder: total,
    })
    .returning();

  return {
    collectionUrl: inserted,
    questionsPerArticle: collection.questionsPerArticle,
    difficulty: collection.difficulty,
  };
}
