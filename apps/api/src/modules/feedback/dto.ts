import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const feedbackIdParamSchema = z.object({
  id: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const createFeedbackBodySchema = z.object({
  type: z.enum(['bug', 'feature', 'general']).default('general'),
  title: z.string().min(3).max(200),
  body: z.string().max(2000).optional(),
  pageUrl: z.string().max(500).optional(),
});

export const updateFeedbackStatusBodySchema = z.object({
  status: z.enum(['open', 'acknowledged', 'resolved', 'closed']),
});

const feedbackItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  userEmail: z.string().nullable(),
  userName: z.string().nullable(),
  type: z.string(),
  title: z.string(),
  body: z.string().nullable(),
  status: z.string(),
  pageUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const listFeedbackResponseSchema = z.object({
  feedback: z.array(feedbackItemSchema),
  total: z.number(),
});

export const createFeedbackResponseSchema = z.object({
  feedback: feedbackItemSchema,
});

export const updateFeedbackStatusResponseSchema = z.object({
  success: z.boolean(),
});

export const listFeedbackQuerySchema = z.object({
  status: z.enum(['open', 'acknowledged', 'resolved', 'closed']).optional(),
});
