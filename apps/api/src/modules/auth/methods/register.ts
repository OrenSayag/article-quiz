import { hash } from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users, projects } from '../../../db/schema.js';
import type { RegisterRequest } from '../dto.js';
import { logger } from '../../../utils/logger.js';

export async function registerUser(
  input: RegisterRequest,
): Promise<{ message: string }> {
  const { email, password, firstName, lastName } = input;

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (existing) {
    throw new EmailAlreadyExistsError();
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

  logger.info({ email, projectId: defaultProject.id }, 'User registered with default project');
  return { message: 'User registered successfully' };
}

export class EmailAlreadyExistsError extends Error {
  constructor() {
    super('Email already registered');
    this.name = 'EmailAlreadyExistsError';
  }
}
