import { createRoute } from '@hono/zod-openapi';
import {
  feedbackIdParamSchema,
  createFeedbackBodySchema,
  updateFeedbackStatusBodySchema,
  listFeedbackResponseSchema,
  createFeedbackResponseSchema,
  updateFeedbackStatusResponseSchema,
  listFeedbackQuerySchema,
  errorResponseSchema,
} from './dto.js';

export const listFeedbackRoute = createRoute({
  method: 'get',
  path: '/feedback',
  request: { query: listFeedbackQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: listFeedbackResponseSchema } },
      description: 'List of all feedback (admin only)',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Forbidden — admin access required',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Feedback'],
  summary: 'List all feedback (admin only)',
});

export const createFeedbackRoute = createRoute({
  method: 'post',
  path: '/feedback',
  request: {
    body: { content: { 'application/json': { schema: createFeedbackBodySchema } } },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: createFeedbackResponseSchema } },
      description: 'Feedback submitted',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Feedback'],
  summary: 'Submit feedback',
});

export const updateFeedbackStatusRoute = createRoute({
  method: 'patch',
  path: '/feedback/{id}/status',
  request: {
    params: feedbackIdParamSchema,
    body: { content: { 'application/json': { schema: updateFeedbackStatusBodySchema } } },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: updateFeedbackStatusResponseSchema } },
      description: 'Feedback status updated',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Forbidden — admin access required',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Feedback not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Feedback'],
  summary: 'Update feedback status (admin only)',
});
