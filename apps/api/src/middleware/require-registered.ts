import type { MiddlewareHandler } from 'hono';
import type { AuthContext } from './require-auth.js';

/** Paths that guests ARE allowed to POST to (quiz-taking). */
const GUEST_ALLOWED_PATTERNS = [
  /\/collections\/[^/]+\/quiz\//,
  /\/quiz-attempts\//,
];

/**
 * Hono middleware that rejects guest users with 403 on write operations.
 * GET requests and quiz-taking routes pass through.
 */
export const requireRegistered: MiddlewareHandler<{
  Variables: { auth: AuthContext };
}> = async (c, next) => {
  if (c.req.method === 'GET') return next();

  const path = c.req.path;
  if (GUEST_ALLOWED_PATTERNS.some((p) => p.test(path))) return next();

  const auth = c.get('auth');
  if (auth?.isGuest) {
    return c.json({ error: 'Sign up for full access.' }, 403);
  }
  await next();
};
