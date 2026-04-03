import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const collectionResponseSchema = z.object({
  id: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  projectId: z.string(),
  name: z.string().openapi({ example: 'React Basics' }),
  sourceType: z.enum(['article', 'repo']).openapi({ example: 'article' }),
  repoId: z.string().nullable().openapi({ example: null }),
  analysisStatus: z.string().nullable().openapi({ example: null }),
  analysisError: z.string().nullable().openapi({ example: null }),
  questionsPerArticle: z.number().openapi({ example: 5 }),
  difficulty: z.enum(['easy', 'medium', 'hard']).openapi({ example: 'medium' }),
  sortOrder: z.number().openapi({ example: 0 }),
  createdAt: z.string().openapi({ example: '2026-03-23T00:00:00Z' }),
  updatedAt: z.string().openapi({ example: '2026-03-23T00:00:00Z' }),
});

export const collectionListResponseSchema = z.array(collectionResponseSchema);

export const createCollectionRequestSchema = z.object({
  name: z.string().min(1).max(200).openapi({ example: 'React Basics' }),
  sourceType: z.enum(['article', 'repo']).default('article').openapi({ example: 'article' }),
});

export const updateCollectionRequestSchema = z.object({
  name: z.string().min(1).max(200).optional().openapi({ example: 'React Advanced' }),
  questionsPerArticle: z.number().min(1).max(20).optional().openapi({ example: 5 }),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional().openapi({ example: 'medium' }),
});

export const projectIdParamSchema = z.object({
  projectId: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const collectionIdParamSchema = z.object({
  id: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const reorderCollectionsRequestSchema = z.object({
  projectId: z.string(),
  orderedIds: z.array(z.string()).min(1),
});

export const duplicateCollectionResponseSchema = collectionResponseSchema;

export const moveCollectionRequestSchema = z.object({
  targetProjectId: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export type CreateCollectionRequest = z.infer<typeof createCollectionRequestSchema>;
export type UpdateCollectionRequest = z.infer<typeof updateCollectionRequestSchema>;
export type ReorderCollectionsRequest = z.infer<typeof reorderCollectionsRequestSchema>;
export type MoveCollectionRequest = z.infer<typeof moveCollectionRequestSchema>;
