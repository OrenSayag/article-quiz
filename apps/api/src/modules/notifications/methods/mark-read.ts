import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { notifications } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function markAllRead(userId: string) {
  await db
    .update(notifications)
    .set({ read: true })
    .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
}

export async function markOneRead(userId: string, notificationId: string) {
  const [updated] = await db
    .update(notifications)
    .set({ read: true })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning();

  if (!updated) {
    throw new NotFoundException('Notification not found');
  }
}
