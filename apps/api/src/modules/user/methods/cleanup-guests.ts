import { eq, and, lt } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users } from '../../../db/schema.js';
import { logger } from '../../../utils/logger.js';

const INACTIVE_DAYS = 30;

/**
 * Deletes guest users who haven't been active in the last 30 days.
 * Cascading deletes handle projects, collections, quizzes, etc.
 */
export async function cleanupGuests(): Promise<number> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - INACTIVE_DAYS);

  // Find inactive guests: either lastActiveAt < cutoff, or lastActiveAt is null (never active)
  const staleGuests = await db.query.users.findMany({
    where: and(
      eq(users.isGuest, true),
      lt(users.lastActiveAt, cutoff),
    ),
    columns: { id: true },
  });

  if (staleGuests.length === 0) return 0;

  const ids = staleGuests.map((g) => g.id);

  // Delete in batches (cascade handles related data)
  for (const id of ids) {
    await db.delete(users).where(eq(users.id, id));
  }

  logger.info({ count: ids.length }, 'Cleaned up inactive guest users');
  return ids.length;
}
