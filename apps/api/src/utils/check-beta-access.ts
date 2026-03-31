import { config } from '../config.js';
import { ForbiddenException } from './exceptions.js';

/**
 * Throws ForbiddenException if closed-beta is active and the email is not on the allow-list.
 * No-op when BETA_ALLOWED_EMAILS is empty (open mode).
 */
export function checkBetaAccess(email: string): void {
  const { allowedEmails } = config.beta;
  if (allowedEmails.length === 0) return;

  if (!allowedEmails.includes(email.toLowerCase())) {
    throw new ForbiddenException('This app is currently in closed beta.');
  }
}
