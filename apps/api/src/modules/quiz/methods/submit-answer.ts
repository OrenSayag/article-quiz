import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { quizAttempts } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { QuestionSnapshot, Answer } from '../dto.js';

export async function submitAnswer(
  userId: string,
  attemptId: string,
  questionId: string,
  selectedIndex: number,
) {
  const attempt = await db.query.quizAttempts.findFirst({
    where: eq(quizAttempts.id, attemptId),
  });

  if (!attempt || attempt.userId !== userId) {
    throw new NotFoundException('Attempt not found');
  }

  if (attempt.status !== 'in_progress') {
    throw new NotFoundException('Attempt is not in progress');
  }

  const snapshot = attempt.questionsSnapshot as QuestionSnapshot[];
  const question = snapshot.find((q) => q.id === questionId);

  if (!question) {
    throw new NotFoundException('Question not found in this attempt');
  }

  // Idempotent: if already answered, return existing result
  const existingAnswers = attempt.answers as Answer[];
  const existingAnswer = existingAnswers.find((a) => a.questionId === questionId);

  if (existingAnswer) {
    return {
      correct: existingAnswer.correct,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      sourceQuote: question.sourceQuote,
    };
  }

  const correct = selectedIndex === question.correctIndex;

  const updatedAnswers: Answer[] = [
    ...existingAnswers,
    { questionId, selectedIndex, correct },
  ];

  await db
    .update(quizAttempts)
    .set({ answers: updatedAnswers })
    .where(eq(quizAttempts.id, attemptId));

  return {
    correct,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
    sourceQuote: question.sourceQuote,
  };
}
