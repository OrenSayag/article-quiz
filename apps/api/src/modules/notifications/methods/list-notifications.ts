import { eq, and, desc, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { notifications } from '../../../db/schema.js';

export async function listNotifications(userId: string) {
  const rows = await db.query.notifications.findMany({
    where: eq(notifications.userId, userId),
    orderBy: desc(notifications.createdAt),
    limit: 50,
  });

  const [{ value: unreadCount }] = await db
    .select({ value: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));

  return {
    notifications: rows.map((n) => ({
      id: n.id,
      type: n.type,
      message: n.message,
      linkTo: n.linkTo,
      read: n.read,
      createdAt: n.createdAt?.toISOString() ?? new Date().toISOString(),
    })),
    unreadCount,
  };
}
