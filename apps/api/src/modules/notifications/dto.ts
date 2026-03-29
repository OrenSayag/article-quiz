import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const notificationIdParamSchema = z.object({
  id: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

const notificationSchema = z.object({
  id: z.string(),
  type: z.string(),
  message: z.string(),
  linkTo: z.string(),
  read: z.boolean(),
  createdAt: z.string(),
});

export const listNotificationsResponseSchema = z.object({
  notifications: z.array(notificationSchema),
  unreadCount: z.number(),
});

export const markReadResponseSchema = z.object({
  success: z.boolean(),
});
