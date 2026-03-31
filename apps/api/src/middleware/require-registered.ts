import type { MiddlewareHandler } from 'hono';
import type { AuthContext } from './require-auth.js';

/**
 * Hono middleware that rejects guest users with 403 on write operations.
 * GET requests pass through (guests can read).
 */
export const requireRegistered: MiddlewareHandler<{
  Variables: { auth: AuthContext };
}> = async (c, next) => {
  if (c.req.method === 'GET') return next();

  const { isGuest } = c.get('auth');
  if (isGuest) {
    return c.json({ error: 'Sign up for full access.' }, 403);
  }
  await next();
};
