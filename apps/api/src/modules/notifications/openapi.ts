import { createRoute } from '@hono/zod-openapi';
import {
  notificationIdParamSchema,
  listNotificationsResponseSchema,
  markReadResponseSchema,
  errorResponseSchema,
} from './dto.js';

export const listNotificationsRoute = createRoute({
  method: 'get',
  path: '/notifications',
  responses: {
    200: {
      content: { 'application/json': { schema: listNotificationsResponseSchema } },
      description: 'List of notifications with unread count',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Notifications'],
  summary: 'List notifications',
  description: 'Returns notifications for the authenticated user, newest first',
});

export const markAllReadRoute = createRoute({
  method: 'post',
  path: '/notifications/mark-read',
  responses: {
    200: {
      content: { 'application/json': { schema: markReadResponseSchema } },
      description: 'All notifications marked as read',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Notifications'],
  summary: 'Mark all as read',
  description: 'Marks all notifications as read for the authenticated user',
});

export const markOneReadRoute = createRoute({
  method: 'post',
  path: '/notifications/{id}/mark-read',
  request: { params: notificationIdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: markReadResponseSchema } },
      description: 'Notification marked as read',
    },
    404: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Notification not found',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Notifications'],
  summary: 'Mark one as read',
  description: 'Marks a single notification as read',
});
