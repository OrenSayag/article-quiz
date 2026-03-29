import { createRoute } from '@hono/zod-openapi';
import {
  historyQuerySchema,
  listHistoryResponseSchema,
  statsResponseSchema,
  errorResponseSchema,
} from './dto.js';

export const listHistoryRoute = createRoute({
  method: 'get',
  path: '/history',
  request: { query: historyQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: listHistoryResponseSchema } },
      description: 'List of completed quiz attempts grouped by collection',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['History'],
  summary: 'List quiz history',
  description: 'Returns completed quiz attempts grouped by collection, newest first',
});

export const getStatsRoute = createRoute({
  method: 'get',
  path: '/history/stats',
  responses: {
    200: {
      content: { 'application/json': { schema: statsResponseSchema } },
      description: 'Dashboard statistics',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['History'],
  summary: 'Get dashboard stats',
  description: 'Returns quizzes taken, average score, and collection count',
});
