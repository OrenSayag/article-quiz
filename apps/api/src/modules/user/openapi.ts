import { createRoute } from '@hono/zod-openapi';
import {
  sessionResponseSchema,
  errorResponseSchema,
  updatePreferencesRequestSchema,
  updatePreferencesResponseSchema,
  convertGuestRequestSchema,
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

export const convertGuestRoute = createRoute({
  method: 'post',
  path: '/convert',
  request: {
    body: {
      content: { 'application/json': { schema: convertGuestRequestSchema } },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: sessionResponseSchema } },
      description: 'Guest converted to regular account',
    },
    400: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Invalid request or email already taken',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Closed beta — email not allowed',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['User'],
  summary: 'Convert guest to account',
  description: 'Converts a guest user to a regular account with email and password. Preserves all existing data.',
});
