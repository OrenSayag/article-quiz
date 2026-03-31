import { createRoute } from '@hono/zod-openapi';
import {
  projectListResponseSchema,
  projectResponseSchema,
  createProjectRequestSchema,
  updateProjectRequestSchema,
  projectIdParamSchema,
  errorResponseSchema,
} from './dto.js';

export const listProjectsRoute = createRoute({
  method: 'get',
  path: '/',
  responses: {
    200: {
      content: { 'application/json': { schema: projectListResponseSchema } },
      description: 'List of user projects',
    },
  },
  tags: ['Projects'],
  summary: 'List projects',
  description: 'Returns all projects owned by the authenticated user',
});

export const createProjectRoute = createRoute({
  method: 'post',
  path: '/',
  request: {
    body: {
      content: {
        'application/json': { schema: createProjectRequestSchema },
      },
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: projectResponseSchema } },
      description: 'Project created',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Projects'],
  summary: 'Create project',
  description: 'Creates a new project for the authenticated user',
});

export const updateProjectRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  request: {
    params: projectIdParamSchema,
    body: {
      content: {
        'application/json': { schema: updateProjectRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: projectResponseSchema } },
      description: 'Project updated',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Project not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Projects'],
  summary: 'Update project',
  description: 'Renames a project',
});

export const deleteProjectRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  request: {
    params: projectIdParamSchema,
  },
  responses: {
    200: {
      content: { 'application/json': { schema: projectResponseSchema } },
      description: 'Project deleted',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Project not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Projects'],
  summary: 'Delete project',
  description: 'Deletes a project and all its collections',
});
