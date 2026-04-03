import { eq, and, inArray } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, collectionUrls, repoModules } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function generateModules(
  userId: string,
  collectionId: string,
  moduleIds?: string[],
) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: { columns: { userId: true } } },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  if (!collection.repoId) {
    throw new NotFoundException('No repo linked to this collection');
  }

  // Get modules to generate for
  let modules;
  if (moduleIds?.length) {
    modules = await db.query.repoModules.findMany({
      where: and(
        eq(repoModules.repoId, collection.repoId),
        inArray(repoModules.id, moduleIds),
      ),
      orderBy: (rm, { asc }) => [asc(rm.sortOrder)],
    });
  } else {
    modules = await db.query.repoModules.findMany({
      where: eq(repoModules.repoId, collection.repoId),
      orderBy: (rm, { asc }) => [asc(rm.sortOrder)],
    });
  }

  if (!modules.length) {
    throw new NotFoundException('No modules found');
  }

  // Get repo info for synthetic URL construction
  const repo = await db.query.repos.findFirst({
    where: eq(collections.repoId!, collection.repoId),
    columns: { owner: true, name: true, commitSha: true },
  });

  // Create collectionUrl entries for each module (if not already linked)
  const created: Array<{
    id: string;
    collectionId: string;
    url: string;
    moduleId: string;
    questionsPerArticle: number;
    difficulty: string;
  }> = [];

  const existingCount = await db.query.collectionUrls.findMany({
    where: eq(collectionUrls.collectionId, collectionId),
    columns: { id: true },
  });

  for (let i = 0; i < modules.length; i++) {
    const mod = modules[i];

    // Skip if already linked to a collectionUrl
    if (mod.collectionUrlId) continue;

    // Synthetic URL for cache deduplication
    const syntheticUrl = `github://${repo?.owner}/${repo?.name}@${repo?.commitSha}/${slugify(mod.name)}`;

    const [urlRow] = await db
      .insert(collectionUrls)
      .values({
        collectionId,
        url: syntheticUrl,
        title: mod.name,
        status: 'processing',
        repoModuleId: mod.id,
        sortOrder: existingCount.length + i,
      })
      .returning();

    // Link module back to collectionUrl
    await db
      .update(repoModules)
      .set({ collectionUrlId: urlRow.id })
      .where(eq(repoModules.id, mod.id));

    created.push({
      id: urlRow.id,
      collectionId,
      url: syntheticUrl,
      moduleId: mod.id,
      questionsPerArticle: collection.questionsPerArticle,
      difficulty: collection.difficulty,
    });
  }

  return { created, questionsPerArticle: collection.questionsPerArticle, difficulty: collection.difficulty };
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
