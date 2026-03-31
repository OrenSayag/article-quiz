import { OpenAPIHono } from '@hono/zod-openapi';
import { getMeRoute, updatePreferencesRoute, convertGuestRoute } from './openapi.js';
import { getMe } from './methods/get-me.js';
import { updatePreferences } from './methods/update-preferences.js';
import { convertGuest } from './methods/convert-guest.js';
import { cleanupGuests } from './methods/cleanup-guests.js';
import type { AuthContext } from '../../middleware/require-auth.js';
import { logger } from '../../utils/logger.js';
import { checkBetaAccess } from '../../utils/check-beta-access.js';
import { ForbiddenException } from '../../utils/exceptions.js';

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

user.openapi(updatePreferencesRoute, async (c) => {
  try {
    const { userId } = c.get('auth');
    const body = c.req.valid('json');
    const result = await updatePreferences(userId, body);
    return c.json(result, 200);
  } catch (error) {
    logger.error({ error }, 'Error updating preferences');
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Cron endpoint — no auth required, protected by CRON_SECRET header
user.post('/cleanup-guests', async (c) => {
  const secret = c.req.header('x-cron-secret');
  if (!secret || secret !== process.env.CRON_SECRET) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  try {
    const deleted = await cleanupGuests();
    return c.json({ deleted }, 200);
  } catch (error) {
    logger.error({ error }, 'Error cleaning up guests');
    return c.json({ error: 'Internal server error' }, 500);
  }
});

user.openapi(convertGuestRoute, async (c) => {
  try {
    const { userId } = c.get('auth');
    const body = c.req.valid('json');
    checkBetaAccess(body.email);
    const userData = await convertGuest(userId, body);
    return c.json({ user: userData }, 200);
  } catch (error) {
    if (error instanceof ForbiddenException) {
      return c.json({ error: error.message }, 403);
    }
    const message = error instanceof Error ? error.message : 'Failed to convert guest';
    if (message === 'Email already in use' || message === 'User is not a guest') {
      return c.json({ error: message }, 400);
    }
    logger.error({ error }, 'Error converting guest');
    return c.json({ error: 'Internal server error' }, 500);
  }
});
