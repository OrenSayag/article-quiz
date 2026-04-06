import { config } from './config.js';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { OpenAPIHono } from '@hono/zod-openapi';
import { swaggerUI } from '@hono/swagger-ui';
import { cors } from 'hono/cors';
import { initAuth, authHandler } from './middleware/auth.js';
import { globalRateLimiter } from './middleware/rate-limit.js';
import { auth } from './modules/auth/index.js';
import { user } from './modules/user/index.js';
import { health } from './modules/health/index.js';
import { guest } from './modules/guest/index.js';
import { projects } from './modules/projects/index.js';
import { collectionsModule } from './modules/collections/index.js';
import { collectionUrlsModule } from './modules/collection-urls/index.js';
import { eventsModule } from './modules/events/index.js';
import { quizModule } from './modules/quiz/index.js';
import { historyModule } from './modules/history/index.js';
import { templatesModule } from './modules/templates/index.js';
import { notificationsModule } from './modules/notifications/index.js';
import { onboardingModule } from './modules/onboarding/index.js';
import { feedbackModule } from './modules/feedback/index.js';
import { repoModule } from './modules/repo/index.js';
import { sharedModule, sharedPublicModule } from './modules/shared/index.js';
import { requireAuth } from './middleware/require-auth.js';
import { requireRegistered } from './middleware/require-registered.js';
import { logger } from './utils/logger.js';
import { quizQueue, quizWorker } from './services/quiz-queue.js';
import { repoQueue, repoWorker } from './services/repo-queue.js';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/dist/queueAdapters/bullMQ.js';
import { HonoAdapter } from '@bull-board/hono';
import { serveStatic } from '@hono/node-server/serve-static';

// Bull Board dashboard
const bullBoardAdapter = new HonoAdapter(serveStatic);
bullBoardAdapter.setBasePath('/api/admin/queues');
createBullBoard({
  queues: [new BullMQAdapter(quizQueue), new BullMQAdapter(repoQueue)],
  serverAdapter: bullBoardAdapter,
});

const app = new OpenAPIHono();

// Global middleware
app.use(
  '*',
  cors({
    origin: [config.server.frontendUrl],
    credentials: true,
  })
);
app.use('*', globalRateLimiter);
app.use('*', initAuth);

// Public routes
app.route('/health', health);
app.route('/auth', auth);
app.route('/guest', guest);
app.route('/', sharedPublicModule);
app.use('/templates', requireAuth());
app.use('/templates/*', requireAuth());
app.route('/', templatesModule);

// Protected routes
app.use('/user/*', requireAuth());
app.route('/user', user);
app.use('/projects/*', requireAuth(), requireRegistered);
app.route('/projects', projects);
app.use('/collections/*', requireAuth(), requireRegistered);
app.route('/', collectionsModule);
app.use('/collection-urls/*', requireAuth(), requireRegistered);
app.route('/', collectionUrlsModule);
app.use('/events', requireAuth());
app.route('/events', eventsModule);
app.use('/quiz-attempts/*', requireAuth());
app.route('/', quizModule);
app.use('/history/*', requireAuth());
app.use('/history', requireAuth());
app.route('/', historyModule);
app.use('/notifications/*', requireAuth());
app.use('/notifications', requireAuth());
app.route('/', notificationsModule);
app.use('/onboarding/*', requireAuth());
app.use('/onboarding', requireAuth());
app.route('/', onboardingModule);
app.use('/feedback/*', requireAuth());
app.use('/feedback', requireAuth());
app.route('/', feedbackModule);
// Share management routes (auth-protected)
app.route('/', sharedModule);
// Repo analysis routes (mounted under /collections/:collectionId/repo/*)
app.route('/collections', repoModule);

// Auth.js built-in routes (handles /api/auth/session, /api/auth/callback, etc.)
app.use('/auth/*', authHandler());

// Bull Board admin dashboard
app.route('/admin/queues', bullBoardAdapter.registerPlugin());

// OpenAPI docs (dev only)
if (!config.server.isProduction) {
  app.doc('/doc', {
    openapi: '3.1.0',
    info: {
      version: '1.0.0',
      title: 'Article Quiz API',
      description: 'Article Quiz API with authentication',
    },
  });
  app.get('/ui', swaggerUI({ url: '/api/doc' }));
}

// Root app: API at /api, static UI at /
const root = new Hono();
root.route('/api', app);
root.use('/*', serveStatic({ root: './public' }));
root.get('*', serveStatic({ root: './public', path: 'index.html' }));

const server = serve({ fetch: root.fetch, port: config.server.port }, (info) => {
  logger.info({ port: info.port }, 'Server is running');
  logger.info(
    { url: `http://localhost:${info.port}/api/ui` },
    'Swagger UI available'
  );
});

// Graceful shutdown
async function shutdown() {
  logger.info('Shutting down...');
  await quizWorker.close();
  await quizQueue.close();
  await repoWorker.close();
  await repoQueue.close();
  server.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
