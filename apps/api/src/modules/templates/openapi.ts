import { createRoute } from '@hono/zod-openapi';
import {
  templateIdParamSchema,
  cloneTemplateRequestSchema,
  listTemplatesResponseSchema,
  cloneTemplateResponseSchema,
  errorResponseSchema,
} from './dto.js';

export const listTemplatesRoute = createRoute({
  method: 'get',
  path: '/templates',
  responses: {
    200: {
      content: { 'application/json': { schema: listTemplatesResponseSchema } },
      description: 'List of available templates',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Templates'],
  summary: 'List templates',
  description: 'Returns available template collections with article and question counts',
});

export const cloneTemplateRoute = createRoute({
  method: 'post',
  path: '/templates/{id}/clone',
  request: {
    params: templateIdParamSchema,
    body: {
      content: { 'application/json': { schema: cloneTemplateRequestSchema } },
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: cloneTemplateResponseSchema } },
      description: 'Template cloned',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Template or project not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Templates'],
  summary: 'Clone template',
  description: 'Clones a template collection into the user\'s project',
});
