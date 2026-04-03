import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import {
  listFeedbackRoute,
  createFeedbackRoute,
  updateFeedbackStatusRoute,
} from './openapi.js';
import { listFeedback } from './methods/list-feedback.js';
import { createFeedback } from './methods/create-feedback.js';
import { updateFeedbackStatus } from './methods/update-status.js';
import { NotFoundException } from '../../utils/exceptions.js';
import { config } from '../../config.js';
import { logger } from '../../utils/logger.js';

type Variables = { auth: AuthContext };

function isAdmin(email: string | null): boolean {
  return (
    !!email &&
    !!config.admin.email &&
    email.toLowerCase() === config.admin.email.toLowerCase()
  );
}

export const feedbackModule = new OpenAPIHono<{ Variables: Variables }>();

feedbackModule.openapi(listFeedbackRoute, async (ctx) => {
  try {
    const { email } = ctx.get('auth');
    if (!isAdmin(email)) {
      return ctx.json({ error: 'Admin access required' }, 403);
    }
    const { status } = ctx.req.valid('query');
    const result = await listFeedback(status);
    return ctx.json(result, 200);
  } catch (error) {
    logger.error({ error }, 'Error listing feedback');
    return ctx.json({ error: 'Failed to list feedback' }, 500);
  }
});

feedbackModule.openapi(createFeedbackRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const body = ctx.req.valid('json');
    const result = await createFeedback(userId, body);
    return ctx.json(result, 201);
  } catch (error) {
    logger.error({ error }, 'Error creating feedback');
    return ctx.json({ error: 'Failed to submit feedback' }, 500);
  }
});

feedbackModule.openapi(updateFeedbackStatusRoute, async (ctx) => {
  try {
    const { email } = ctx.get('auth');
    if (!isAdmin(email)) {
      return ctx.json({ error: 'Admin access required' }, 403);
    }
    const { id } = ctx.req.valid('param');
    const { status } = ctx.req.valid('json');
    await updateFeedbackStatus(id, status);
    return ctx.json({ success: true }, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error updating feedback status');
    return ctx.json({ error: 'Failed to update feedback status' }, 500);
  }
});
