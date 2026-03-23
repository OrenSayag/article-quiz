import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const projectResponseSchema = z.object({
  id: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  userId: z.string(),
  name: z.string().openapi({ example: 'My Learning Project' }),
  createdAt: z.string().openapi({ example: '2026-03-23T00:00:00Z' }),
  updatedAt: z.string().openapi({ example: '2026-03-23T00:00:00Z' }),
});

export const projectListResponseSchema = z.array(projectResponseSchema);

export const createProjectRequestSchema = z.object({
  name: z.string().min(1).max(100).openapi({ example: 'My Learning Project' }),
});

export const updateProjectRequestSchema = z.object({
  name: z.string().min(1).max(100).openapi({ example: 'Renamed Project' }),
});

export const projectIdParamSchema = z.object({
  id: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export type CreateProjectRequest = z.infer<typeof createProjectRequestSchema>;
export type UpdateProjectRequest = z.infer<typeof updateProjectRequestSchema>;
