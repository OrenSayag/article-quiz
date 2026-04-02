import { hash } from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users, projects, collections } from '../../../db/schema.js';
import type { RegisterRequest } from '../dto.js';
import { ConflictException } from '../../../utils/exceptions.js';
import { cloneTemplate } from '../../templates/methods/clone-template.js';
import { logger } from '../../../utils/logger.js';

export async function registerUser(
  input: RegisterRequest,
): Promise<{ message: string }> {
  const { email, password, firstName, lastName } = input;

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (existing) {
    throw new ConflictException('Email already registered');
  }

  const hashedPassword = await hash(password, 12);

  const [newUser] = await db.insert(users).values({
    email,
    hashedPassword,
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
    isGuest: false,
  }).returning();

  const [defaultProject] = await db.insert(projects).values({
    userId: newUser.id,
    name: 'My Project',
  }).returning();

  await db.update(users)
    .set({ defaultProjectId: defaultProject.id })
    .where(eq(users.id, newUser.id));

  // Clone all template collections for the new user
  const templates = await db.query.collections.findMany({
    where: eq(collections.isTemplate, true),
    columns: { id: true },
  });

  let lastCollectionId: string | null = null;
  for (const tmpl of templates) {
    try {
      const cloned = await cloneTemplate(newUser.id, tmpl.id, defaultProject.id);
      lastCollectionId = cloned.id;
    } catch (err) {
      logger.warn({ templateId: tmpl.id, error: err }, 'Failed to clone template for new user');
    }
  }

  if (lastCollectionId) {
    await db.update(users)
      .set({ lastCollectionId })
      .where(eq(users.id, newUser.id));
  }

  logger.info({ email, projectId: defaultProject.id, templatesCloned: templates.length }, 'User registered with default project and templates');
  return { message: 'User registered successfully' };
}
