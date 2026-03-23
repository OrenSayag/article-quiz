import Credentials from '@auth/core/providers/credentials';
import type { AuthConfig } from '@hono/auth-js';
import { compare } from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from './db/index.js';
import { config } from './config.js';
import { users, projects } from './db/schema.js';

export function getAuthConfig(): AuthConfig {
  return {
    providers: [
      Credentials({
        id: 'credentials',
        credentials: {
          email: { type: 'email' },
          password: { type: 'password' },
        },
        async authorize(credentials) {
          const email = credentials.email as string;
          const password = credentials.password as string;

          if (!email || !password) return null;

          const user = await db.query.users.findFirst({
            where: eq(users.email, email),
          });

          if (!user || !user.hashedPassword) return null;

          const isValid = await compare(password, user.hashedPassword);
          if (!isValid) return null;

          return {
            id: user.id,
            email: user.email,
            name: user.name,
          };
        },
      }),
      Credentials({
        id: 'guest',
        credentials: {
          guestId: { type: 'text' },
        },
        async authorize(credentials) {
          const guestId = credentials.guestId as string;
          if (!guestId) return null;

          let guestUser = await db.query.users.findFirst({
            where: eq(users.guestId, guestId),
          });

          if (!guestUser) {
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

            guestUser = created;
          }

          return {
            id: guestUser.id,
            name: guestUser.name || 'Guest',
          };
        },
      }),
    ],
    basePath: '/api/auth',
    session: { strategy: 'jwt', maxAge: config.auth.sessionMaxAgeSeconds },
    pages: {
      signIn: `${config.server.frontendUrl}/login`,
    },
    callbacks: {
      async jwt({ token, user }) {
        if (user) {
          token.id = user.id;
        }
        return token;
      },
      session({ session, token }) {
        if (token?.id) {
          session.user.id = token.id as string;
        }
        return session;
      },
    },
  };
}
