import { Hono } from 'hono';
import type { AuthContext } from '../../middleware/require-auth.js';
import { analyzeRepo } from './methods/analyze-repo.js';
import { listModules } from './methods/list-modules.js';
import { reorderModules } from './methods/reorder-modules.js';
import { deleteModule } from './methods/delete-module.js';
import { generateModules } from './methods/generate-modules.js';
import { repoQueue } from '../../services/repo-queue.js';
import { quizQueue } from '../../services/quiz-queue.js';
import { NotFoundException, ForbiddenException } from '../../utils/exceptions.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

export const repoModule = new Hono<{ Variables: Variables }>();

// POST /collections/:collectionId/repo/analyze
repoModule.post('/:collectionId/repo/analyze', async (ctx) => {
  try {
    const { userId, isGuest } = ctx.get('auth');

    if (isGuest) {
      return ctx.json({ error: 'Sign up to analyze repositories.' }, 403);
    }

    const collectionId = ctx.req.param('collectionId');
    const body = await ctx.req.json<{ repoUrl: string }>();

    if (!body.repoUrl) {
      return ctx.json({ error: 'repoUrl is required' }, 400);
    }

    const result = await analyzeRepo(userId, collectionId, body.repoUrl);

    // Queue the analysis job
    await repoQueue.add(`repo-${collectionId}`, {
      userId,
      collectionId,
      repoUrl: body.repoUrl,
    });

    return ctx.json({ status: 'analyzing', collectionId }, 202);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    if (error instanceof ForbiddenException) {
      return ctx.json({ error: error.message }, 403);
    }
    if (error instanceof Error && error.message.includes('Invalid GitHub URL')) {
      return ctx.json({ error: error.message }, 400);
    }
    logger.error({ error }, 'Error analyzing repo');
    return ctx.json({ error: 'Failed to start analysis' }, 500);
  }
});

// GET /collections/:collectionId/repo/modules
repoModule.get('/:collectionId/repo/modules', async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const collectionId = ctx.req.param('collectionId');
    const result = await listModules(userId, collectionId);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error listing modules');
    return ctx.json({ error: 'Failed to list modules' }, 500);
  }
});

// PUT /collections/:collectionId/repo/modules/reorder
repoModule.put('/:collectionId/repo/modules/reorder', async (ctx) => {
  try {
    const { userId, isGuest } = ctx.get('auth');

    if (isGuest) {
      return ctx.json({ error: 'Sign up for full access.' }, 403);
    }

    const collectionId = ctx.req.param('collectionId');
    const body = await ctx.req.json<{ orderedIds: string[] }>();

    if (!Array.isArray(body.orderedIds)) {
      return ctx.json({ error: 'orderedIds array is required' }, 400);
    }

    const result = await reorderModules(userId, collectionId, body.orderedIds);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error reordering modules');
    return ctx.json({ error: 'Failed to reorder modules' }, 500);
  }
});

// DELETE /collections/:collectionId/repo/modules/:moduleId
repoModule.delete('/:collectionId/repo/modules/:moduleId', async (ctx) => {
  try {
    const { userId, isGuest } = ctx.get('auth');

    if (isGuest) {
      return ctx.json({ error: 'Sign up for full access.' }, 403);
    }

    const collectionId = ctx.req.param('collectionId');
    const moduleId = ctx.req.param('moduleId');
    const result = await deleteModule(userId, collectionId, moduleId);
    return ctx.json(result, 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error deleting module');
    return ctx.json({ error: 'Failed to delete module' }, 500);
  }
});

// POST /collections/:collectionId/repo/generate
repoModule.post('/:collectionId/repo/generate', async (ctx) => {
  try {
    const { userId, isGuest } = ctx.get('auth');

    if (isGuest) {
      return ctx.json({ error: 'Sign up for full access.' }, 403);
    }

    const collectionId = ctx.req.param('collectionId');
    const body = await ctx.req.json<{ moduleIds?: string[] }>().catch(() => ({}));

    const { created, questionsPerArticle, difficulty } = await generateModules(
      userId,
      collectionId,
      (body as { moduleIds?: string[] }).moduleIds,
    );

    // Queue quiz generation jobs for each new collectionUrl
    logger.info(
      { collectionId, created: created.length, moduleIds: created.map((e) => e.moduleId) },
      'Queueing quiz generation for repo modules',
    );

    if (created.length > 0) {
      await quizQueue.addBulk(
        created.map((entry) => ({
          name: `quiz-${entry.id}`,
          data: {
            userId,
            collectionUrlId: entry.id,
            collectionId,
            url: entry.url,
            questionsPerArticle,
            difficulty,
          },
        })),
      );
      logger.info({ collectionId, queued: created.length }, 'Quiz generation jobs queued');
    } else {
      logger.info({ collectionId }, 'No new modules to queue (all already linked)');
    }

    return ctx.json({ queued: created.length }, 202);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error generating module quizzes');
    return ctx.json({ error: 'Failed to generate quizzes' }, 500);
  }
});
