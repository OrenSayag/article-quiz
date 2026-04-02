/**
 * Seed script: creates template collections with curated article URLs
 * and enqueues quiz generation jobs for each.
 *
 * Usage: npx tsx src/scripts/seed-templates.ts
 *
 * Prerequisites: Postgres and Redis must be running.
 * The BullMQ worker (main API server) should be running to process jobs.
 */

import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import * as schema from '../db/schema.js';

// ─── Config ──────────────────────────────────────────────────────────────────

const DATABASE_URL = process.env.DATABASE_URL;
const REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';

if (!DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const client = postgres(DATABASE_URL);
const db = drizzle(client, { schema });
const redis = new Redis(REDIS_URL, { maxRetriesPerRequest: null });
const quizQueue = new Queue('generate-quiz', { connection: redis });

const SYSTEM_USER_GUEST_ID = '__system_template_owner__';

// ─── Template definitions ────────────────────────────────────────────────────

interface TemplateDefinition {
  name: string;
  difficulty: string;
  questionsPerArticle: number;
  urls: string[];
}

const templates: TemplateDefinition[] = [
  {
    name: 'Technology & Innovation',
    difficulty: 'medium',
    questionsPerArticle: 5,
    urls: [
      'https://waitbutwhy.com/2015/01/artificial-intelligence-revolution-1.html',
      'https://www.wired.com/story/mirrorworld-ar-next-big-tech-platform/',
      'https://ncase.me/trust/',
      'https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/',
    ],
  },
  {
    name: 'Science & Nature',
    difficulty: 'medium',
    questionsPerArticle: 5,
    urls: [
      'https://waitbutwhy.com/2014/05/fermi-paradox.html',
      'https://www.nationalgeographic.com/science/article/the-big-idea-can-we-save-the-worlds-coral-reefs',
      'https://en.wikipedia.org/wiki/Black_hole',
      'https://www.quantamagazine.org/how-the-brain-distinguishes-memories-from-perceptions-20221214/',
    ],
  },
  {
    name: 'History & Culture',
    difficulty: 'medium',
    questionsPerArticle: 5,
    urls: [
      'https://www.internetsociety.org/internet/history-internet/brief-history-internet/',
      'https://www.bbc.com/future/article/20190218-are-we-on-the-road-to-civilisation-collapse',
      'https://en.wikipedia.org/wiki/Fall_of_the_Roman_Empire',
      'https://en.wikipedia.org/wiki/History_of_writing',
    ],
  },
  {
    name: 'Business & Startups',
    difficulty: 'medium',
    questionsPerArticle: 5,
    urls: [
      'https://paulgraham.com/startupideas.html',
      'https://paulgraham.com/ds.html',
      'https://www.joelonsoftware.com/2002/11/11/the-law-of-leaky-abstractions/',
      'https://stripe.com/blog/payment-api-design',
    ],
  },
  {
    name: 'Psychology & Decision Making',
    difficulty: 'easy',
    questionsPerArticle: 5,
    urls: [
      'https://jamesclear.com/atomic-habits-summary',
      'https://fs.blog/mental-models/',
      'https://markmanson.net/not-giving-a-fuck',
      'https://waitbutwhy.com/2013/10/why-procrastinators-procrastinate.html',
    ],
  },
];

// ─── Seed logic ──────────────────────────────────────────────────────────────

async function getOrCreateSystemUser() {
  const existing = await db.query.users.findFirst({
    where: eq(schema.users.guestId, SYSTEM_USER_GUEST_ID),
  });
  if (existing) return existing;

  const [user] = await db
    .insert(schema.users)
    .values({
      firstName: 'System',
      isGuest: false,
      guestId: SYSTEM_USER_GUEST_ID,
    })
    .returning();

  return user;
}

async function getOrCreateSystemProject(userId: string) {
  const existing = await db.query.projects.findFirst({
    where: eq(schema.projects.userId, userId),
  });
  if (existing) return existing;

  const [project] = await db
    .insert(schema.projects)
    .values({ userId, name: 'Templates' })
    .returning();

  return project;
}

async function seedTemplate(
  projectId: string,
  userId: string,
  def: TemplateDefinition,
  sortOrder: number,
) {
  // Check if a template with this name already exists
  const allTemplates = await db.query.collections.findMany({
    where: eq(schema.collections.isTemplate, true),
  });
  const existingTemplate = allTemplates.find((t) => t.name === def.name);

  if (existingTemplate) {
    console.log(`  skip  Template "${def.name}" already exists`);
    return existingTemplate;
  }

  // Create template collection
  const [collection] = await db
    .insert(schema.collections)
    .values({
      projectId,
      name: def.name,
      questionsPerArticle: def.questionsPerArticle,
      difficulty: def.difficulty,
      sortOrder,
      isTemplate: true,
    })
    .returning();

  console.log(`  +  Created template "${def.name}" (${collection.id})`);

  // Add URLs
  for (let i = 0; i < def.urls.length; i++) {
    const url = def.urls[i];

    const [collectionUrl] = await db
      .insert(schema.collectionUrls)
      .values({
        collectionId: collection.id,
        url,
        status: 'processing',
        sortOrder: i,
      })
      .returning();

    // Enqueue generation job
    await quizQueue.add(`quiz-${collectionUrl.id}`, {
      userId,
      collectionUrlId: collectionUrl.id,
      collectionId: collection.id,
      url,
      questionsPerArticle: def.questionsPerArticle,
      difficulty: def.difficulty,
    });

    console.log(`     enqueued: ${url}`);
  }

  return collection;
}

async function main() {
  console.log('Seeding template collections...\n');

  const user = await getOrCreateSystemUser();
  console.log(`System user: ${user.id}`);

  const project = await getOrCreateSystemProject(user.id);
  console.log(`System project: ${project.id}\n`);

  for (let i = 0; i < templates.length; i++) {
    await seedTemplate(project.id, user.id, templates[i], i);
  }

  // Wait for queue to accept all jobs
  await quizQueue.close();

  console.log('\nSeed complete! Jobs enqueued for processing.');
  console.log('Make sure the API server is running to process the queue.\n');

  await redis.quit();
  await client.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
