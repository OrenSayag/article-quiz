import { eq, and, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collectionUrls, collections } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import { normalizeUrl } from '../../../utils/url-hash.js';

export async function importUrls(userId: string, collectionId: string, rawUrls: string[]) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  const normalized = rawUrls.map(normalizeUrl);
  const unique = [...new Set(normalized)];

  // Get existing URLs to skip duplicates
  const existing = await db.query.collectionUrls.findMany({
    where: eq(collectionUrls.collectionId, collectionId),
    columns: { url: true },
  });
  const existingSet = new Set(existing.map((u) => u.url));

  const toInsert = unique.filter((url) => !existingSet.has(url));
  if (toInsert.length === 0) {
    return {
      inserted: [],
      skipped: unique.length,
      questionsPerArticle: collection.questionsPerArticle,
      difficulty: collection.difficulty,
    };
  }

  const [{ total }] = await db
    .select({ total: count() })
    .from(collectionUrls)
    .where(eq(collectionUrls.collectionId, collectionId));

  const rows = toInsert.map((url, i) => ({
    collectionId,
    url,
    status: 'processing' as const,
    sortOrder: total + i,
  }));

  const inserted = await db.insert(collectionUrls).values(rows).returning();

  return {
    inserted,
    skipped: unique.length - toInsert.length,
    questionsPerArticle: collection.questionsPerArticle,
    difficulty: collection.difficulty,
  };
}
