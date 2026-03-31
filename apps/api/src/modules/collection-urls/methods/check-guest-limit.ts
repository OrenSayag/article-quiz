import { eq, sql } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collectionUrls, collections, projects } from '../../../db/schema.js';
import { config } from '../../../config.js';
import { ForbiddenException } from '../../../utils/exceptions.js';

/**
 * Counts all collection URLs owned by a user (across all projects/collections).
 */
async function countUserUrls(userId: string): Promise<number> {
  const [result] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(collectionUrls)
    .innerJoin(collections, eq(collectionUrls.collectionId, collections.id))
    .innerJoin(projects, eq(collections.projectId, projects.id))
    .where(eq(projects.userId, userId));

  return result.total;
}

/**
 * Throws ForbiddenException if a guest user has reached the quiz generation limit.
 * No-op for registered users.
 *
 * @param isGuest - whether the current user is a guest
 * @param userId - the user's ID
 * @param requested - how many new generations are being requested (default 1)
 */
export async function checkGuestGenerationLimit(
  isGuest: boolean,
  userId: string,
  requested: number = 1,
): Promise<void> {
  if (!isGuest) return;

  const limit = config.guest.quizGenerationLimit;
  const current = await countUserUrls(userId);
  const remaining = Math.max(0, limit - current);

  if (requested > remaining) {
    throw new ForbiddenException(
      `Guest accounts are limited to ${limit} quiz generations. You have ${remaining} remaining. Sign up for unlimited access.`,
    );
  }
}
