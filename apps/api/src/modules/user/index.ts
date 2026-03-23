import { OpenAPIHono } from '@hono/zod-openapi';
import { getMeRoute } from './openapi.js';
import { getMe } from './methods/get-me.js';
import type { AuthContext } from '../../middleware/require-auth.js';
import { logger } from '../../utils/logger.js';

type Variables = { auth: AuthContext };

export const user = new OpenAPIHono<{ Variables: Variables }>();

user.openapi(getMeRoute, async (c) => {
  try {
    const { userId, email } = c.get('auth');
    const userData = await getMe(userId, email);
    return c.json({ user: userData }, 200);
  } catch (error) {
    logger.error({ error }, 'Error getting current user');
    return c.json({ error: 'Internal server error' }, 500);
  }
});
