import { createRoute } from '@hono/zod-openapi';
import {
  sessionResponseSchema,
  errorResponseSchema,
  updatePreferencesRequestSchema,
  updatePreferencesResponseSchema,
} from './dto.js';

export const getMeRoute = createRoute({
  method: 'get',
  path: '/me',
  responses: {
    200: {
      content: { 'application/json': { schema: sessionResponseSchema } },
      description: 'Current authenticated user',
    },
    401: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Not authenticated',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['User'],
  summary: 'Get current authenticated user',
  description: 'Returns the currently authenticated user session',
});

export const updatePreferencesRoute = createRoute({
  method: 'patch',
  path: '/preferences',
  request: {
    body: {
      content: {
        'application/json': {
          schema: updatePreferencesRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: updatePreferencesResponseSchema } },
      description: 'Preferences updated',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['User'],
  summary: 'Update user preferences',
  description: 'Updates the last viewed project and collection for cross-device sync',
});
