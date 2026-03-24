import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users } from '../../../db/schema.js';

export async function getMe(userId: string, email: string | null) {
  const dbUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  return {
    id: userId,
    email: email || null,
    firstName: dbUser?.firstName || null,
    lastName: dbUser?.lastName || null,
    image: dbUser?.image || null,
    isGuest: dbUser?.isGuest || false,
    defaultProjectId: dbUser?.defaultProjectId || null,
    lastCollectionId: dbUser?.lastCollectionId || null,
  };
}
