import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users } from '../../../db/schema.js';
import { config } from '../../../config.js';

export async function getMe(userId: string, email: string | null) {
  const dbUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  const isAdmin =
    !!email &&
    !!config.admin.email &&
    email.toLowerCase() === config.admin.email.toLowerCase();

  return {
    id: userId,
    email: email || null,
    firstName: dbUser?.firstName || null,
    lastName: dbUser?.lastName || null,
    image: dbUser?.image || null,
    isGuest: dbUser?.isGuest || false,
    isAdmin,
    defaultProjectId: dbUser?.defaultProjectId || null,
    lastCollectionId: dbUser?.lastCollectionId || null,
  };
}
