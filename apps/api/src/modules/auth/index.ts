import { OpenAPIHono } from '@hono/zod-openapi';
import { loginRoute, registerRoute } from './openapi.js';
import { loginWithCredentials } from './methods/login.js';
import { registerUser } from './methods/register.js';
import { UnauthenticatedException, ConflictException, ForbiddenException } from '../../utils/exceptions.js';
import { authRateLimiter } from '../../middleware/rate-limit.js';
import { config } from '../../config.js';
import { logger } from '../../utils/logger.js';
import { checkBetaAccess } from '../../utils/check-beta-access.js';
import { notifyAdmin } from '../../services/green-api.js';

export const auth = new OpenAPIHono();

auth.use('/login', authRateLimiter);
auth.use('/register', authRateLimiter);

auth.openapi(loginRoute, async (c) => {
  try {
    const body = c.req.valid('json');
    checkBetaAccess(body.email);
    const { cookies } = await loginWithCredentials(body, config.server.internalUrl);

    for (const cookie of cookies) {
      c.header('Set-Cookie', cookie, { append: true });
    }

    if (body.email.toLowerCase() !== config.admin.email.toLowerCase()) {
      notifyAdmin(`[Article Quiz] 🔑 User logged in: ${body.email}`);
    }
    return c.json({ message: 'Login successful' }, 200);
  } catch (error) {
    if (error instanceof ForbiddenException) {
      return c.json({ error: error.message }, 403);
    }
    if (error instanceof UnauthenticatedException) {
      return c.json({ error: error.message }, 401);
    }
    logger.error({ error }, 'Error during login');
    return c.json({ error: 'Login failed' }, 500);
  }
});

auth.openapi(registerRoute, async (c) => {
  try {
    const body = c.req.valid('json');
    checkBetaAccess(body.email);
    const result = await registerUser(body);
    notifyAdmin(`🆕 New user registered: ${body.email}`);
    return c.json(result, 201);
  } catch (error) {
    if (error instanceof ForbiddenException) {
      return c.json({ error: error.message }, 403);
    }
    if (error instanceof ConflictException) {
      return c.json({ error: error.message }, 409);
    }
    logger.error({ error }, 'Error during registration');
    return c.json({ error: 'Registration failed' }, 500);
  }
});
