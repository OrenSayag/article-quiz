import type { GuestLoginRequest } from '../dto.js';
import { logger } from '../../../utils/logger.js';

export async function guestLogin(
  input: GuestLoginRequest,
  internalApiUrl: string,
): Promise<{ cookies: string[] }> {
  const { guestId } = input;

  // Fetch CSRF token from Auth.js
  const csrfResponse = await fetch(`${internalApiUrl}/api/auth/csrf`);
  if (!csrfResponse.ok) {
    logger.error({ status: csrfResponse.status }, 'Failed to fetch CSRF token');
    throw new Error('Failed to initiate guest login');
  }

  const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };
  const csrfCookie = csrfResponse.headers.get('set-cookie') || '';

  // Sign in via Auth.js guest credentials provider
  const signInResponse = await fetch(
    `${internalApiUrl}/api/auth/callback/guest`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        cookie: csrfCookie,
      },
      body: new URLSearchParams({
        guestId,
        csrfToken,
      }),
      redirect: 'manual',
    }
  );

  const cookies = signInResponse.headers.getSetCookie();
  const hasSessionCookie = cookies.some((c) =>
    c.startsWith('authjs.session-token=')
  );

  if (!hasSessionCookie) {
    logger.error(
      { guestId, status: signInResponse.status, headers: Object.fromEntries(signInResponse.headers) },
      'Guest login failed - no session cookie returned',
    );
    throw new Error('Failed to create guest session');
  }

  logger.info({ guestId }, 'Guest logged in');
  return { cookies };
}
