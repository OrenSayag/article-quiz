import { db } from '../db/index.js';
import { notifications } from '../db/schema.js';
import { eventBus } from './event-bus.js';
import { logger } from '../utils/logger.js';

interface CreateNotificationParams {
  userId: string;
  type: string;
  message: string;
  linkTo: string;
}

export async function createNotification(params: CreateNotificationParams) {
  try {
    const [row] = await db
      .insert(notifications)
      .values({
        userId: params.userId,
        type: params.type,
        message: params.message,
        linkTo: params.linkTo,
      })
      .returning();

    eventBus.emitNotificationCreated({
      userId: params.userId,
      notification: {
        id: row.id,
        type: row.type,
        message: row.message,
        linkTo: row.linkTo,
        read: row.read,
        createdAt: row.createdAt?.toISOString() ?? new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error({ error, ...params }, 'Failed to create notification');
  }
}
