import { eq, and } from 'drizzle-orm';
import { db } from '../db/index.js';
import { quizzes, questions } from '../db/schema.js';
import { hashUrl } from '../utils/url-hash.js';
import type { GeneratedQuestion } from './claude-client.js';

export async function findCachedQuiz(url: string, questionsPerArticle: number, difficulty: string) {
  const urlHash = hashUrl(url);

  const quiz = await db.query.quizzes.findFirst({
    where: and(
      eq(quizzes.urlHash, urlHash),
      eq(quizzes.questionsPerArticle, questionsPerArticle),
      eq(quizzes.difficulty, difficulty),
    ),
    with: { questions: true },
  });

  return quiz;
}

export async function cacheQuiz(
  url: string,
  questionsPerArticle: number,
  difficulty: string,
  generatedQuestions: GeneratedQuestion[],
  sourceUrl?: string,
) {
  const urlHash = hashUrl(url);

  const [quiz] = await db
    .insert(quizzes)
    .values({ url, urlHash, questionsPerArticle, difficulty })
    .onConflictDoUpdate({
      target: [quizzes.urlHash, quizzes.questionsPerArticle, quizzes.difficulty],
      set: { generatedAt: new Date() },
    })
    .returning();

  // Delete old questions if this is an update
  await db.delete(questions).where(eq(questions.quizId, quiz.id));

  // Insert new questions
  if (generatedQuestions.length > 0) {
    await db.insert(questions).values(
      generatedQuestions.map((q) => ({
        quizId: quiz.id,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        sourceQuote: q.sourceQuote,
        sourceUrl: sourceUrl ?? url,
      })),
    );
  }

  return { quizId: quiz.id, questionCount: generatedQuestions.length };
}
