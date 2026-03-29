import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import { listNotificationsRoute, markAllReadRoute, markOneReadRoute } from './openapi.js';
import { listNotifications } from './methods/list-notifications.js';
import { markAllRead, markOneRead } from './methods/mark-read.js';
import { NotFoundException } from '../../utils/exceptions.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

export const notificationsModule = new OpenAPIHono<{ Variables: Variables }>();

notificationsModule.openapi(listNotificationsRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const result = await listNotifications(userId);
    return ctx.json(result, 200);
  } catch (error) {
    logger.error({ error }, 'Error listing notifications');
    return ctx.json({ error: 'Failed to list notifications' }, 500);
  }
});

notificationsModule.openapi(markAllReadRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    await markAllRead(userId);
    return ctx.json({ success: true }, 200);
  } catch (error) {
    logger.error({ error }, 'Error marking all as read');
    return ctx.json({ error: 'Failed to mark as read' }, 500);
  }
});

notificationsModule.openapi(markOneReadRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { id } = ctx.req.valid('param');
    await markOneRead(userId, id);
    return ctx.json({ success: true }, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error marking notification as read');
    return ctx.json({ error: 'Failed to mark as read' }, 500);
  }
});
