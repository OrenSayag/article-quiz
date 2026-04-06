import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const collectionIdParamSchema = z.object({
  collectionId: z
    .string()
    .openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const shareTokenParamSchema = z.object({
  token: z.string().min(1).openapi({ example: 'a1b2c3d4e5' }),
});

const sourceFileSchema = z.object({
  path: z.string(),
  githubUrl: z.string(),
  supported: z.boolean().optional(),
});

const sharedQuestionSchema = z.object({
  id: z.string(),
  text: z.string(),
  options: z.array(z.string()),
  correctIndex: z.number(),
  explanation: z.string(),
  sourceQuote: z.string(),
  sourceUrl: z.string(),
  sourceFiles: z.array(sourceFileSchema).optional(),
  urlTitle: z.string().optional(),
});

export const createShareRequestSchema = z.object({
  collectionUrlId: z.string().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const createShareResponseSchema = z.object({
  shareToken: z.string(),
  shareUrl: z.string(),
});

export const getShareInfoResponseSchema = z.object({
  shareToken: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
  title: z.string(),
  questionCount: z.number(),
  difficulty: z.string(),
});

export const sharedQuizResponseSchema = z.object({
  title: z.string(),
  difficulty: z.string(),
  questions: z.array(sharedQuestionSchema),
});

export type SharedQuestion = z.infer<typeof sharedQuestionSchema>;
