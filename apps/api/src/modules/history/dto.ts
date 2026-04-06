import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const historyQuerySchema = z.object({
  collectionId: z.string().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

const attemptSummarySchema = z.object({
  id: z.string(),
  collectionId: z.string(),
  collectionName: z.string(),
  projectId: z.string(),
  score: z.number(),
  total: z.number(),
  percentage: z.number(),
  completedAt: z.string(),
  collectionUrlTitle: z.string().nullable(),
});

export const historyGroupSchema = z.object({
  collectionId: z.string(),
  collectionName: z.string(),
  projectId: z.string(),
  attempts: z.array(attemptSummarySchema),
});

export const listHistoryResponseSchema = z.object({
  groups: z.array(historyGroupSchema),
});

export const statsResponseSchema = z.object({
  quizzesTaken: z.number(),
  averageScore: z.number().nullable(),
  collectionCount: z.number(),
});

