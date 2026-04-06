import { createRoute } from '@hono/zod-openapi';
import {
  collectionIdParamSchema,
  shareTokenParamSchema,
  createShareRequestSchema,
  createShareResponseSchema,
  getShareInfoResponseSchema,
  sharedQuizResponseSchema,
  errorResponseSchema,
} from './dto.js';

export const createShareRoute = createRoute({
  method: 'post',
  path: '/collections/{collectionId}/share',
  request: {
    params: collectionIdParamSchema,
    body: {
      content: { 'application/json': { schema: createShareRequestSchema } },
      required: false,
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: createShareResponseSchema } },
      description: 'Share link created (or existing returned)',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Collection not found or no questions available',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Shared Quizzes'],
  summary: 'Create share link',
});

export const revokeShareRoute = createRoute({
  method: 'delete',
  path: '/collections/{collectionId}/share',
  request: { params: collectionIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Share link revoked',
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
  tags: ['Shared Quizzes'],
  summary: 'Revoke share link',
});

export const getShareInfoRoute = createRoute({
  method: 'get',
  path: '/collections/{collectionId}/share',
  request: { params: collectionIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: getShareInfoResponseSchema } },
      description: 'Share info',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'No active share link',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Shared Quizzes'],
  summary: 'Get share info',
});

export const getSharedQuizRoute = createRoute({
  method: 'get',
  path: '/shared/{token}',
  request: { params: shareTokenParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: sharedQuizResponseSchema } },
      description: 'Full quiz data',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Quiz not found or expired',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Shared Quizzes'],
  summary: 'Get shared quiz (public)',
});
