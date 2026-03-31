import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users } from '../../../db/schema.js';
import bcrypt from 'bcryptjs';

export async function convertGuest(
  userId: string,
  data: { email: string; password: string; firstName: string; lastName?: string },
) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user || !user.isGuest) {
    throw new Error('User is not a guest');
  }

  // Check if email is already taken by another user
  const existingEmail = await db.query.users.findFirst({
    where: eq(users.email, data.email),
  });

  if (existingEmail && existingEmail.id !== userId) {
    throw new Error('Email already in use');
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);

  const [updated] = await db
    .update(users)
    .set({
      email: data.email,
      hashedPassword,
      firstName: data.firstName,
      lastName: data.lastName || null,
      isGuest: false,
      guestId: null,
    })
    .where(eq(users.id, userId))
    .returning();

  return {
    id: updated.id,
    email: updated.email,
    firstName: updated.firstName,
    lastName: updated.lastName,
    image: updated.image,
    isGuest: false,
    defaultProjectId: updated.defaultProjectId,
    lastCollectionId: updated.lastCollectionId,
  };
}
