import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const sessionResponseSchema = z.object({
  user: z.object({
    id: z.string().openapi({ example: 'clx1234...' }),
    email: z.string().nullable().openapi({ example: 'user@example.com' }),
    firstName: z.string().nullable().openapi({ example: 'John' }),
    lastName: z.string().nullable().openapi({ example: 'Doe' }),
    image: z.string().nullable().openapi({ example: null }),
    isGuest: z.boolean().openapi({ example: false }),
    defaultProjectId: z.string().nullable().openapi({ example: null }),
    lastCollectionId: z.string().nullable().openapi({ example: null }),
  }),
});

export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const updatePreferencesRequestSchema = z.object({
  lastProjectId: z.string().optional().openapi({ example: 'proj-uuid' }),
  lastCollectionId: z.string().nullable().optional().openapi({ example: 'coll-uuid' }),
});

export const updatePreferencesResponseSchema = z.object({
  defaultProjectId: z.string().nullable().openapi({ example: 'proj-uuid' }),
  lastCollectionId: z.string().nullable().openapi({ example: 'coll-uuid' }),
});

export type UpdatePreferencesRequest = z.infer<typeof updatePreferencesRequestSchema>;
export type UpdatePreferencesResponse = z.infer<typeof updatePreferencesResponseSchema>;
