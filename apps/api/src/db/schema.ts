import {
  pgTable,
  text,
  boolean,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text('name'),
  firstName: text('first_name'),
  lastName: text('last_name'),
  email: text('email').unique(),
  hashedPassword: text('hashed_password'),
  image: text('image'),
  isGuest: boolean('is_guest').notNull().default(false),
  guestId: text('guest_id').unique(),
});
