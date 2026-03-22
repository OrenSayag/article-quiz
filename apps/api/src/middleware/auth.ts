import { initAuthConfig, authHandler } from '@hono/auth-js';
import { getAuthConfig } from '../auth.js';
import { config } from '../config.js';

export { authHandler };

export const initAuth = initAuthConfig(() => ({
  ...getAuthConfig(),
  secret: config.auth.secret,
}));
