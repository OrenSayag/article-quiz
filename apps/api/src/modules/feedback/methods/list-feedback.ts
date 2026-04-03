import { eq, desc, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { feedback, users } from '../../../db/schema.js';
import { formatFeedbackItem } from './format-feedback.js';

export async function listFeedback(statusFilter?: string) {
  const conditions = statusFilter ? eq(feedback.status, statusFilter) : undefined;

  const rows = await db
    .select({
      id: feedback.id,
      userId: feedback.userId,
      userEmail: users.email,
      userFirstName: users.firstName,
      userLastName: users.lastName,
      type: feedback.type,
      title: feedback.title,
      body: feedback.body,
      status: feedback.status,
      pageUrl: feedback.pageUrl,
      createdAt: feedback.createdAt,
      updatedAt: feedback.updatedAt,
    })
    .from(feedback)
    .leftJoin(users, eq(feedback.userId, users.id))
    .where(conditions)
    .orderBy(desc(feedback.createdAt))
    .limit(200);

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(feedback)
    .where(conditions);

  return {
    feedback: rows.map(formatFeedbackItem),
    total,
  };
}
