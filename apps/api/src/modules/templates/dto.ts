import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const templateIdParamSchema = z.object({
  id: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const cloneTemplateRequestSchema = z.object({
  projectId: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const templateResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  questionsPerArticle: z.number(),
  articleCount: z.number(),
  questionCount: z.number(),
});

export const listTemplatesResponseSchema = z.array(templateResponseSchema);

export const cloneTemplateResponseSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  name: z.string(),
});
