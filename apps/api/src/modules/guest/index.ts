import { OpenAPIHono } from '@hono/zod-openapi';
import { guestLoginRoute } from './openapi.js';
import { guestLogin } from './methods/guest-login.js';
import { authRateLimiter } from '../../middleware/rate-limit.js';
import { logger } from '../../utils/logger.js';
import { config } from '../../config.js';

export const guest = new OpenAPIHono();

guest.use('/login', authRateLimiter);

guest.openapi(guestLoginRoute, async (c) => {
  try {
    const body = c.req.valid('json');
    const { cookies } = await guestLogin(body, config.server.internalUrl);

    for (const cookie of cookies) {
      c.header('Set-Cookie', cookie, { append: true });
    }

    return c.json({ user: { id: '', isGuest: true } }, 200);
  } catch (error) {
    logger.error({ error }, 'Error during guest login');
    return c.json({ error: 'Failed to create guest session' }, 500);
  }
});
