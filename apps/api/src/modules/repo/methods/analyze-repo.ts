import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections } from '../../../db/schema.js';
import { parseGithubUrl } from '../../../services/github-client.js';
import { NotFoundException, ForbiddenException } from '../../../utils/exceptions.js';

export async function analyzeRepo(userId: string, collectionId: string, repoUrl: string) {
  // Validate collection ownership and source type
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: { columns: { userId: true } } },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  if (collection.sourceType !== 'repo') {
    throw new ForbiddenException('This collection is not a repository collection');
  }

  // Validate GitHub URL
  const { owner, repo } = parseGithubUrl(repoUrl);

  // Set analysis status — persisted in DB, drives UI state
  await db
    .update(collections)
    .set({ analysisStatus: 'analyzing', analysisError: null })
    .where(eq(collections.id, collectionId));

  return { owner, repo, collectionId };
}
