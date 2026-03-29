import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import { listHistoryRoute, getStatsRoute } from './openapi.js';
import { listHistory } from './methods/list-history.js';
import { getStats } from './methods/get-stats.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

export const historyModule = new OpenAPIHono<{ Variables: Variables }>();

historyModule.openapi(listHistoryRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('query');
    const result = await listHistory(userId, collectionId);
    return ctx.json(result, 200);
  } catch (error) {
    logger.error({ error }, 'Error listing history');
    return ctx.json({ error: 'Failed to list history' }, 500);
  }
});

historyModule.openapi(getStatsRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const result = await getStats(userId);
    return ctx.json(result, 200);
  } catch (error) {
    logger.error({ error }, 'Error getting stats');
    return ctx.json({ error: 'Failed to get stats' }, 500);
  }
});
