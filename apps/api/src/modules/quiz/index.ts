import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import {
  getCurrentAttemptRoute,
  startQuizRoute,
  submitAnswerRoute,
  completeQuizRoute,
  getAttemptRoute,
  deepExplainRoute,
  syncAnswersRoute,
} from './openapi.js';
import { getCurrentAttempt } from './methods/get-current-attempt.js';
import { startQuiz } from './methods/start-quiz.js';
import { submitAnswer } from './methods/submit-answer.js';
import { completeQuiz } from './methods/complete-quiz.js';
import { getAttempt } from './methods/get-attempt.js';
import { deepExplain } from './methods/deep-explain.js';
import { syncAnswers } from './methods/sync-answers.js';
import { NotFoundException } from '../../utils/exceptions.js';
import { logger } from '../../utils/logger.js';
import type { QuestionSnapshot } from './dto.js';

type Variables = {
  auth: AuthContext;
};

function stripSensitiveFields(questions: QuestionSnapshot[]) {
  return questions.map(({ correctIndex, explanation, sourceQuote, ...safe }) => safe);
}

export const quizModule = new OpenAPIHono<{ Variables: Variables }>();

quizModule.openapi(getCurrentAttemptRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const { collectionUrlId } = ctx.req.valid('query');
    const { attempt, answeredQuestions } = await getCurrentAttempt(userId, collectionId, collectionUrlId);
    return ctx.json(
      {
        id: attempt.id,
        collectionId: attempt.collectionId,
        questionsSnapshot: stripSensitiveFields(
          attempt.questionsSnapshot as QuestionSnapshot[],
        ),
        answeredQuestions,
        total: attempt.total,
        status: 'in_progress' as const,
        startedAt: attempt.startedAt?.toISOString() ?? new Date().toISOString(),
      },
      200,
    );
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error getting current attempt');
    return ctx.json({ error: 'Failed to get current attempt' }, 500);
  }
});

quizModule.openapi(startQuizRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const body = ctx.req.valid('json');
    const { attempt } = await startQuiz(userId, collectionId, body?.collectionUrlId);
    return ctx.json(
      {
        id: attempt.id,
        collectionId: attempt.collectionId,
        questionsSnapshot: stripSensitiveFields(
          attempt.questionsSnapshot as QuestionSnapshot[],
        ),
        answers: attempt.answers as [],
        total: attempt.total,
        status: attempt.status as 'in_progress',
        startedAt: attempt.startedAt?.toISOString() ?? new Date().toISOString(),
      },
      201,
    );
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error starting quiz');
    return ctx.json({ error: 'Failed to start quiz' }, 500);
  }
});

quizModule.openapi(submitAnswerRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { attemptId } = ctx.req.valid('param');
    const { questionId, selectedIndex } = ctx.req.valid('json');
    const result = await submitAnswer(userId, attemptId, questionId, selectedIndex);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error submitting answer');
    return ctx.json({ error: 'Failed to submit answer' }, 500);
  }
});

quizModule.openapi(completeQuizRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { attemptId } = ctx.req.valid('param');
    const attempt = await completeQuiz(userId, attemptId);
    return ctx.json(
      {
        id: attempt.id,
        collectionId: attempt.collectionId,
        questionsSnapshot: attempt.questionsSnapshot as QuestionSnapshot[],
        answers: attempt.answers as { questionId: string; selectedIndex: number; correct: boolean }[],
        score: attempt.score!,
        total: attempt.total,
        status: attempt.status as 'completed',
        startedAt: attempt.startedAt?.toISOString() ?? new Date().toISOString(),
        completedAt: attempt.completedAt?.toISOString() ?? new Date().toISOString(),
      },
      200,
    );
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error completing quiz');
    return ctx.json({ error: 'Failed to complete quiz' }, 500);
  }
});

quizModule.openapi(getAttemptRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { attemptId } = ctx.req.valid('param');
    const attempt = await getAttempt(userId, attemptId);
    return ctx.json(
      {
        id: attempt.id,
        collectionId: attempt.collectionId,
        questionsSnapshot: attempt.questionsSnapshot,
        answers: attempt.answers as { questionId: string; selectedIndex: number; correct: boolean }[],
        score: attempt.score ?? null,
        total: attempt.total,
        status: attempt.status as 'in_progress' | 'completed',
        startedAt: attempt.startedAt?.toISOString() ?? new Date().toISOString(),
        completedAt: attempt.completedAt?.toISOString() ?? null,
      },
      200,
    );
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error getting attempt');
    return ctx.json({ error: 'Failed to get attempt' }, 500);
  }
});

quizModule.openapi(syncAnswersRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { attemptId } = ctx.req.valid('param');
    const { answers } = ctx.req.valid('json');
    const result = await syncAnswers(userId, attemptId, answers);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error syncing answers');
    return ctx.json({ error: 'Failed to sync answers' }, 500);
  }
});

quizModule.openapi(deepExplainRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { attemptId } = ctx.req.valid('param');
    const { questionId } = ctx.req.valid('json');
    const result = await deepExplain(userId, attemptId, questionId);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error generating deep explanation');
    return ctx.json({ error: 'Failed to generate explanation' }, 500);
  }
});
