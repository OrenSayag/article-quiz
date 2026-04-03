import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { feedback } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function updateFeedbackStatus(id: string, status: string) {
  const existing = await db.query.feedback.findFirst({
    where: eq(feedback.id, id),
  });

  if (!existing) {
    throw new NotFoundException('Feedback not found');
  }

  await db
    .update(feedback)
    .set({ status, updatedAt: new Date() })
    .where(eq(feedback.id, id));
}
