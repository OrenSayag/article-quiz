import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const urlStatusSchema = z.enum([
  'processing',
  'fetching',
  'generating',
  'generated',
  'error',
]);

export const collectionUrlResponseSchema = z.object({
  id: z.string(),
  collectionId: z.string(),
  url: z.string(),
  title: z.string().nullable(),
  status: urlStatusSchema,
  errorMessage: z.string().nullable(),
  questionCount: z.number(),
  sortOrder: z.number(),
  addedAt: z.string(),
});

export const collectionUrlListResponseSchema = z.array(collectionUrlResponseSchema);

export const addUrlRequestSchema = z.object({
  url: z.string().url().openapi({ example: 'https://example.com/article' }),
});

export const collectionIdParamSchema = z.object({
  collectionId: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const urlIdParamSchema = z.object({
  id: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const reorderUrlsRequestSchema = z.object({
  orderedIds: z.array(z.string()).min(1),
});

export const importUrlsRequestSchema = z.object({
  urls: z.array(z.string().url()).min(1).max(50).openapi({
    example: ['https://example.com/article-1', 'https://example.com/article-2'],
  }),
});

export const importUrlsResponseSchema = z.object({
  imported: z.array(collectionUrlResponseSchema),
  skipped: z.number(),
});

export type AddUrlRequest = z.infer<typeof addUrlRequestSchema>;
export type ImportUrlsRequest = z.infer<typeof importUrlsRequestSchema>;
export type ReorderUrlsRequest = z.infer<typeof reorderUrlsRequestSchema>;
