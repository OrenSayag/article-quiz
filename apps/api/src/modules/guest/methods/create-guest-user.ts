import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users, projects, collections } from '../../../db/schema.js';
import { cloneTemplate } from '../../templates/methods/clone-template.js';

/**
 * Creates a new guest user with a default project and cloned template collections.
 * Returns the created user record.
 */
export async function createGuestUser(guestId: string) {
  const [created] = await db
    .insert(users)
    .values({
      id: crypto.randomUUID(),
      firstName: 'Guest',
      isGuest: true,
      guestId,
    })
    .returning();

  const [defaultProject] = await db
    .insert(projects)
    .values({
      userId: created.id,
      name: 'My Project',
    })
    .returning();

  await db
    .update(users)
    .set({ defaultProjectId: defaultProject.id })
    .where(eq(users.id, created.id));

  // Clone all template collections for the guest
  const templates = await db.query.collections.findMany({
    where: eq(collections.isTemplate, true),
    columns: { id: true },
  });

  let lastCollectionId: string | null = null;
  for (const tmpl of templates) {
    const cloned = await cloneTemplate(created.id, tmpl.id, defaultProject.id);
    lastCollectionId = cloned.id;
  }

  if (lastCollectionId) {
    await db
      .update(users)
      .set({ lastCollectionId })
      .where(eq(users.id, created.id));
  }

  return created;
}
