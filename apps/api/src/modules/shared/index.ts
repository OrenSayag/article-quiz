import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import { config } from '../../config.js';
import {
  createShareRoute,
  revokeShareRoute,
  getShareInfoRoute,
  getSharedQuizRoute,
} from './openapi.js';
import { createShare } from './methods/create-share.js';
import { revokeShare } from './methods/revoke-share.js';
import { getShareInfo } from './methods/get-share-info.js';
import { getSharedQuiz } from './methods/get-shared-quiz.js';
import { NotFoundException } from '../../utils/exceptions.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

export const sharedModule = new OpenAPIHono<{ Variables: Variables }>();

sharedModule.openapi(createShareRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const body = ctx.req.valid('json');
    const result = await createShare(userId, collectionId, config.server.frontendUrl, body?.collectionUrlId);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error creating share link');
    return ctx.json({ error: 'Failed to create share link' }, 500);
  }
});

sharedModule.openapi(revokeShareRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    await revokeShare(userId, collectionId);
    return ctx.json({ error: 'Share link revoked' }, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error revoking share link');
    return ctx.json({ error: 'Failed to revoke share link' }, 500);
  }
});

sharedModule.openapi(getShareInfoRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const result = await getShareInfo(userId, collectionId);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error getting share info');
    return ctx.json({ error: 'Failed to get share info' }, 500);
  }
});

// Public endpoint — no auth
export const sharedPublicModule = new OpenAPIHono();

sharedPublicModule.openapi(getSharedQuizRoute, async (ctx) => {
  try {
    const { token } = ctx.req.valid('param');
    const result = await getSharedQuiz(token);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error getting shared quiz');
    return ctx.json({ error: 'Failed to get shared quiz' }, 500);
  }
});
