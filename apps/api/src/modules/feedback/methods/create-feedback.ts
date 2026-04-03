import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { feedback, users } from '../../../db/schema.js';
import { formatFeedbackItem } from './format-feedback.js';

interface CreateFeedbackInput {
  type: string;
  title: string;
  body?: string;
  pageUrl?: string;
}

export async function createFeedback(userId: string, input: CreateFeedbackInput) {
  const [row] = await db
    .insert(feedback)
    .values({
      userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      pageUrl: input.pageUrl ?? null,
    })
    .returning();

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { email: true, firstName: true, lastName: true },
  });

  return {
    feedback: formatFeedbackItem({
      ...row,
      userEmail: user?.email ?? null,
      userFirstName: user?.firstName ?? null,
      userLastName: user?.lastName ?? null,
    }),
  };
}
