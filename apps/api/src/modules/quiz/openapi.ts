import { createRoute } from '@hono/zod-openapi';
import {
  collectionIdParamSchema,
  attemptIdParamSchema,
  startQuizRequestSchema,
  currentAttemptQuerySchema,
  startQuizResponseSchema,
  submitAnswerRequestSchema,
  submitAnswerResponseSchema,
  completeQuizResponseSchema,
  getAttemptResponseSchema,
  getCurrentAttemptResponseSchema,
  deepExplainRequestSchema,
  deepExplainResponseSchema,
  syncAnswersRequestSchema,
  syncAnswersResponseSchema,
  errorResponseSchema,
} from './dto.js';

export const getCurrentAttemptRoute = createRoute({
  method: 'get',
  path: '/collections/{collectionId}/quiz/current',
  request: { params: collectionIdParamSchema, query: currentAttemptQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: getCurrentAttemptResponseSchema } },
      description: 'Current in-progress attempt',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'No in-progress attempt found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Quiz'],
  summary: 'Get current attempt',
  description: 'Returns the current in-progress quiz attempt for a collection, if any',
});

export const startQuizRoute = createRoute({
  method: 'post',
  path: '/collections/{collectionId}/quiz/start',
  request: {
    params: collectionIdParamSchema,
    body: {
      content: { 'application/json': { schema: startQuizRequestSchema } },
      required: false,
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: startQuizResponseSchema } },
      description: 'Quiz started',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Collection not found or no generated questions',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Quiz'],
  summary: 'Start quiz',
  description: 'Starts a new quiz attempt for the given collection',
});

export const submitAnswerRoute = createRoute({
  method: 'post',
  path: '/quiz-attempts/{attemptId}/answer',
  request: {
    params: attemptIdParamSchema,
    body: {
      content: { 'application/json': { schema: submitAnswerRequestSchema } },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: submitAnswerResponseSchema } },
      description: 'Answer submitted',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Attempt or question not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Quiz'],
  summary: 'Submit answer',
  description: 'Submits an answer to a question and returns the correct answer',
});

export const completeQuizRoute = createRoute({
  method: 'post',
  path: '/quiz-attempts/{attemptId}/complete',
  request: { params: attemptIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: completeQuizResponseSchema } },
      description: 'Quiz completed',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Attempt not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Quiz'],
  summary: 'Complete quiz',
  description: 'Marks the quiz attempt as completed and calculates the score',
});

export const getAttemptRoute = createRoute({
  method: 'get',
  path: '/quiz-attempts/{attemptId}',
  request: { params: attemptIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: getAttemptResponseSchema } },
      description: 'Attempt details',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Attempt not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Quiz'],
  summary: 'Get attempt',
  description: 'Returns full attempt data with questions and deep explanations',
});

export const syncAnswersRoute = createRoute({
  method: 'patch',
  path: '/quiz-attempts/{attemptId}/sync',
  request: {
    params: attemptIdParamSchema,
    body: {
      content: { 'application/json': { schema: syncAnswersRequestSchema } },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: syncAnswersResponseSchema } },
      description: 'Answers synced',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Attempt not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Quiz'],
  summary: 'Sync offline answers',
  description: 'Syncs answers collected while offline with the server state',
});

export const deepExplainRoute = createRoute({
  method: 'post',
  path: '/quiz-attempts/{attemptId}/explain',
  request: {
    params: attemptIdParamSchema,
    body: {
      content: { 'application/json': { schema: deepExplainRequestSchema } },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: deepExplainResponseSchema } },
      description: 'Deep explanation generated',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Attempt or question not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Quiz'],
  summary: 'Deep explain',
  description: 'Generates a detailed educational explanation for a question using AI',
});
