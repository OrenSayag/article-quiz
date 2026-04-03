import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, repoModules, repos } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function listModules(userId: string, collectionId: string) {
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: { columns: { userId: true } } },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  if (!collection.repoId) {
    return { modules: [], repo: null };
  }

  const repo = await db.query.repos.findFirst({
    where: eq(repos.id, collection.repoId),
    columns: { id: true, githubUrl: true, owner: true, name: true, commitSha: true, languageCoverage: true },
  });

  const modules = await db.query.repoModules.findMany({
    where: eq(repoModules.repoId, collection.repoId),
    orderBy: (rm, { asc }) => [asc(rm.sortOrder)],
  });

  return {
    repo,
    modules: modules.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      sourceFiles: m.sourceFiles as Array<{ path: string; githubUrl: string; supported: boolean }>,
      sortOrder: m.sortOrder,
      collectionUrlId: m.collectionUrlId,
    })),
  };
}
