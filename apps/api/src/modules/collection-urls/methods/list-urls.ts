import { eq, and, asc, inArray } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collectionUrls, collections, quizzes, questions } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import { hashUrl } from '../../../utils/url-hash.js';

export async function listUrls(userId: string, collectionId: string) {
  // Verify ownership
  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    with: { project: true },
  });

  if (!collection || collection.project.userId !== userId) {
    throw new NotFoundException('Collection not found');
  }

  const urls = await db.query.collectionUrls.findMany({
    where: eq(collectionUrls.collectionId, collectionId),
    orderBy: [asc(collectionUrls.sortOrder), asc(collectionUrls.addedAt)],
  });

  if (urls.length === 0) return [];

  // Batch lookup question counts for generated URLs
  const generatedUrls = urls.filter((u) => u.status === 'generated');
  const questionCounts = new Map<string, number>();

  if (generatedUrls.length > 0) {
    const hashes = generatedUrls.map((u) => hashUrl(u.url));
    const quizRows = await db.query.quizzes.findMany({
      where: and(
        inArray(quizzes.urlHash, hashes),
        eq(quizzes.questionsPerArticle, collection.questionsPerArticle),
      ),
      with: { questions: true },
    });

    for (const quiz of quizRows) {
      questionCounts.set(quiz.urlHash, quiz.questions.length);
    }
  }

  return urls.map((u) => ({
    ...u,
    questionCount: questionCounts.get(hashUrl(u.url)) ?? 0,
  }));
}
