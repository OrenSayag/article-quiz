import { eq, and, desc, isNull } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { quizAttempts } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { QuestionSnapshot, Answer } from '../dto.js';

export async function getCurrentAttempt(userId: string, collectionId: string, collectionUrlId?: string) {
  const conditions = [
    eq(quizAttempts.userId, userId),
    eq(quizAttempts.collectionId, collectionId),
    eq(quizAttempts.status, 'in_progress'),
  ];
  if (collectionUrlId) {
    conditions.push(eq(quizAttempts.collectionUrlId, collectionUrlId));
  } else {
    conditions.push(isNull(quizAttempts.collectionUrlId));
  }

  const attempt = await db.query.quizAttempts.findFirst({
    where: and(...conditions),
    orderBy: [desc(quizAttempts.startedAt)],
  });

  if (!attempt) {
    throw new NotFoundException('No in-progress attempt');
  }

  const snapshot = attempt.questionsSnapshot as QuestionSnapshot[];
  const answers = attempt.answers as Answer[];

  // Build answered questions with feedback
  const answeredQuestions = answers.map((a) => {
    const question = snapshot.find((q) => q.id === a.questionId)!;
    return {
      questionId: a.questionId,
      selectedIndex: a.selectedIndex,
      correct: a.correct,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      sourceQuote: question.sourceQuote,
    };
  });

  return { attempt, answeredQuestions };
}
