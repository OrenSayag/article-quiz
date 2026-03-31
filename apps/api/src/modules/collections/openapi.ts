import { createRoute } from '@hono/zod-openapi';
import {
  collectionListResponseSchema,
  collectionResponseSchema,
  createCollectionRequestSchema,
  updateCollectionRequestSchema,
  projectIdParamSchema,
  collectionIdParamSchema,
  reorderCollectionsRequestSchema,
  moveCollectionRequestSchema,
  errorResponseSchema,
} from './dto.js';

export const listCollectionsRoute = createRoute({
  method: 'get',
  path: '/projects/{projectId}/collections',
  request: {
    params: projectIdParamSchema,
  },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionListResponseSchema } },
      description: 'List of collections in project',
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
  tags: ['Collections'],
  summary: 'List collections',
  description: 'Returns all collections in a project ordered by sort_order',
});

export const createCollectionRoute = createRoute({
  method: 'post',
  path: '/projects/{projectId}/collections',
  request: {
    params: projectIdParamSchema,
    body: {
      content: {
        'application/json': { schema: createCollectionRequestSchema },
      },
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: collectionResponseSchema } },
      description: 'Collection created',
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
  tags: ['Collections'],
  summary: 'Create collection',
  description: 'Creates a new collection in the specified project',
});

export const updateCollectionRoute = createRoute({
  method: 'patch',
  path: '/collections/{id}',
  request: {
    params: collectionIdParamSchema,
    body: {
      content: {
        'application/json': { schema: updateCollectionRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionResponseSchema } },
      description: 'Collection updated',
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
  tags: ['Collections'],
  summary: 'Update collection',
  description: 'Updates collection name or questionsPerArticle',
});

export const deleteCollectionRoute = createRoute({
  method: 'delete',
  path: '/collections/{id}',
  request: {
    params: collectionIdParamSchema,
  },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionResponseSchema } },
      description: 'Collection deleted',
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
  tags: ['Collections'],
  summary: 'Delete collection',
  description: 'Deletes a collection and all its URLs',
});

export const reorderCollectionsRoute = createRoute({
  method: 'patch',
  path: '/collections/reorder',
  request: {
    body: {
      content: {
        'application/json': { schema: reorderCollectionsRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionListResponseSchema } },
      description: 'Collections reordered',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collections'],
  summary: 'Reorder collections',
  description: 'Updates sort_order for all collections in a project',
});

export const duplicateCollectionRoute = createRoute({
  method: 'post',
  path: '/collections/{id}/duplicate',
  request: {
    params: collectionIdParamSchema,
  },
  responses: {
    201: {
      content: { 'application/json': { schema: collectionResponseSchema } },
      description: 'Collection duplicated',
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
  tags: ['Collections'],
  summary: 'Duplicate collection',
  description: 'Creates a copy of the collection in the same project',
});

export const moveCollectionRoute = createRoute({
  method: 'post',
  path: '/collections/{id}/move',
  request: {
    params: collectionIdParamSchema,
    body: {
      content: {
        'application/json': { schema: moveCollectionRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: collectionResponseSchema } },
      description: 'Collection moved',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Guests cannot modify content',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Collection or target project not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Collections'],
  summary: 'Move collection',
  description: 'Moves a collection to a different project',
});
