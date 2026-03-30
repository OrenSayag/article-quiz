import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users } from '../../../db/schema.js';

export async function dismissOnboarding(userId: string) {
  await db
    .update(users)
    .set({ onboardingDismissed: true })
    .where(eq(users.id, userId));
}
