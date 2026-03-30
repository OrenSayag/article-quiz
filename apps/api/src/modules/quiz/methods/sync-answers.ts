import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { quizAttempts } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import type { QuestionSnapshot, Answer } from '../dto.js';

export interface SyncAnswerInput {
  questionId: string;
  selectedIndex: number;
}

export interface SyncResult {
  synced: number;
  answers: {
    questionId: string;
    selectedIndex: number;
    correct: boolean;
    correctIndex: number;
    explanation: string;
    sourceQuote: string;
  }[];
}

export async function syncAnswers(
  userId: string,
  attemptId: string,
  clientAnswers: SyncAnswerInput[],
): Promise<SyncResult> {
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
  const existingAnswers = attempt.answers as Answer[];
  const answeredIds = new Set(existingAnswers.map((a) => a.questionId));

  const newAnswers: Answer[] = [];
  const resultAnswers: SyncResult['answers'] = [];

  for (const clientAnswer of clientAnswers) {
    const question = snapshot.find((q) => q.id === clientAnswer.questionId);
    if (!question) continue;

    if (answeredIds.has(clientAnswer.questionId)) {
      // Already answered server-side — return existing result
      const existing = existingAnswers.find((a) => a.questionId === clientAnswer.questionId)!;
      resultAnswers.push({
        questionId: clientAnswer.questionId,
        selectedIndex: existing.selectedIndex,
        correct: existing.correct,
        correctIndex: question.correctIndex,
        explanation: question.explanation,
        sourceQuote: question.sourceQuote,
      });
      continue;
    }

    const correct = clientAnswer.selectedIndex === question.correctIndex;
    newAnswers.push({
      questionId: clientAnswer.questionId,
      selectedIndex: clientAnswer.selectedIndex,
      correct,
    });
    answeredIds.add(clientAnswer.questionId);

    resultAnswers.push({
      questionId: clientAnswer.questionId,
      selectedIndex: clientAnswer.selectedIndex,
      correct,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      sourceQuote: question.sourceQuote,
    });
  }

  if (newAnswers.length > 0) {
    const updatedAnswers = [...existingAnswers, ...newAnswers];
    await db
      .update(quizAttempts)
      .set({ answers: updatedAnswers })
      .where(eq(quizAttempts.id, attemptId));
  }

  return {
    synced: newAnswers.length,
    answers: resultAnswers,
  };
}
