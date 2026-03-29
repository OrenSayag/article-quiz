import { eq, count, sql } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, collectionUrls, quizzes, questions } from '../../../db/schema.js';
import { hashUrl } from '../../../utils/url-hash.js';

export async function listTemplates() {
  const templates = await db.query.collections.findMany({
    where: eq(collections.isTemplate, true),
    with: {
      collectionUrls: {
        columns: { url: true, status: true },
      },
    },
  });

  const results = [];

  for (const template of templates) {
    const articleCount = template.collectionUrls.length;

    // Count total questions across all generated URLs
    const generatedUrls = template.collectionUrls.filter((u) => u.status === 'generated');
    let questionCount = 0;

    if (generatedUrls.length > 0) {
      const hashes = generatedUrls.map((u) => hashUrl(u.url));
      const [result] = await db
        .select({ total: count() })
        .from(questions)
        .innerJoin(quizzes, eq(questions.quizId, quizzes.id))
        .where(sql`${quizzes.urlHash} = ANY(${hashes})`);
      questionCount = result?.total ?? 0;
    }

    results.push({
      id: template.id,
      name: template.name,
      questionsPerArticle: template.questionsPerArticle,
      articleCount,
      questionCount,
    });
  }

  return results;
}
