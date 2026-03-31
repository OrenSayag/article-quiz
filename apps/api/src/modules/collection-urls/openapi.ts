import { createRoute } from '@hono/zod-openapi';
import {
  collectionUrlListResponseSchema,
  collectionUrlResponseSchema,
  addUrlRequestSchema,
  importUrlsRequestSchema,
  importUrlsResponseSchema,
  reorderUrlsRequestSchema,
  collectionIdParamSchema,
  urlIdParamSchema,
  errorResponseSchema,
} from './dto.js';

export const listUrlsRoute = createRoute({
  method: 'get',
  path: '/collections/{collectionId}/urls',
  request: { params: collectionIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionUrlListResponseSchema } },
      description: 'List of URLs in collection',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Collection not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collection URLs'],
  summary: 'List URLs',
  description: 'Returns all URLs in a collection with statuses and question counts',
});

export const addUrlRoute = createRoute({
  method: 'post',
  path: '/collections/{collectionId}/urls',
  request: {
    params: collectionIdParamSchema,
    body: {
      content: { 'application/json': { schema: addUrlRequestSchema } },
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: collectionUrlResponseSchema } },
      description: 'URL added',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Collection not found',
    },
    409: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'URL already exists in collection',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collection URLs'],
  summary: 'Add URL',
  description: 'Adds a URL to the collection and triggers quiz generation',
});

export const importUrlsRoute = createRoute({
  method: 'post',
  path: '/collections/{collectionId}/urls/import',
  request: {
    params: collectionIdParamSchema,
    body: {
      content: { 'application/json': { schema: importUrlsRequestSchema } },
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: importUrlsResponseSchema } },
      description: 'URLs imported',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Collection not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collection URLs'],
  summary: 'Import URLs',
  description: 'Bulk import URLs into a collection and trigger quiz generation for each',
});

export const removeUrlRoute = createRoute({
  method: 'delete',
  path: '/collection-urls/{id}',
  request: { params: urlIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionUrlResponseSchema } },
      description: 'URL removed',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'URL not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collection URLs'],
  summary: 'Remove URL',
  description: 'Removes a URL from its collection',
});

export const retryUrlRoute = createRoute({
  method: 'post',
  path: '/collection-urls/{id}/retry',
  request: { params: urlIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionUrlResponseSchema } },
      description: 'URL retry initiated',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'URL not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collection URLs'],
  summary: 'Retry URL',
  description: 'Retries quiz generation for a failed URL',
});

export const regenerateAllRoute = createRoute({
  method: 'post',
  path: '/collections/{collectionId}/urls/regenerate',
  request: { params: collectionIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionUrlListResponseSchema } },
      description: 'Regeneration initiated for all URLs',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Collection not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collection URLs'],
  summary: 'Regenerate all',
  description: 'Re-generates quizzes for all URLs in the collection',
});

export const reorderUrlsRoute = createRoute({
  method: 'patch',
  path: '/collections/{collectionId}/urls/reorder',
  request: {
    params: collectionIdParamSchema,
    body: {
      content: { 'application/json': { schema: reorderUrlsRequestSchema } },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionUrlListResponseSchema } },
      description: 'URLs reordered',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Collection not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collection URLs'],
  summary: 'Reorder URLs',
  description: 'Updates the sort order of URLs in a collection',
});
