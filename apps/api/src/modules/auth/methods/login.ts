import type { LoginRequest } from '../dto.js';
import { UnauthenticatedException } from '../../../utils/exceptions.js';
import { logger } from '../../../utils/logger.js';

export async function loginWithCredentials(
  input: LoginRequest,
  internalApiUrl: string,
): Promise<{ cookies: string[] }> {
  const { email, password } = input;

  // Fetch CSRF token from Auth.js
  const csrfResponse = await fetch(`${internalApiUrl}/api/auth/csrf`);
  if (!csrfResponse.ok) {
    logger.error(
      { status: csrfResponse.status },
      'Failed to fetch CSRF token'
    );
    throw new Error('Failed to initiate login flow');
  }

  const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };
  const csrfCookie = csrfResponse.headers.get('set-cookie') || '';

  // Sign in via Auth.js credentials provider
  const signInResponse = await fetch(
    `${internalApiUrl}/api/auth/callback/credentials`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        cookie: csrfCookie,
      },
      body: new URLSearchParams({
        email,
        password,
        csrfToken,
      }),
      redirect: 'manual',
    }
  );

  // Auth.js sets JWT session cookies on successful login
  const cookies = signInResponse.headers.getSetCookie();
  const hasSessionCookie = cookies.some((c) =>
    c.startsWith('authjs.session-token=')
  );

  if (!hasSessionCookie) {
    logger.warn(
      { email, status: signInResponse.status, headers: Object.fromEntries(signInResponse.headers) },
      'Login failed - no session cookie returned',
    );
    throw new UnauthenticatedException('Invalid email or password');
  }

  logger.info({ email }, 'User logged in');
  return { cookies };
}
