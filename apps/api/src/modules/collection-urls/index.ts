import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import {
  listUrlsRoute,
  addUrlRoute,
  importUrlsRoute,
  removeUrlRoute,
  retryUrlRoute,
  regenerateAllRoute,
  reorderUrlsRoute,
} from './openapi.js';
import { listUrls } from './methods/list-urls.js';
import { addUrl } from './methods/add-url.js';
import { importUrls } from './methods/import-urls.js';
import { removeUrl } from './methods/remove-url.js';
import { retryUrl } from './methods/retry-url.js';
import { regenerateAll } from './methods/regenerate-all.js';
import { reorderUrls } from './methods/reorder-urls.js';
import { jobQueue } from '../../services/job-queue.js';
import { NotFoundException, ConflictException, ForbiddenException } from '../../utils/exceptions.js';
import { checkGuestGenerationLimit } from './methods/check-guest-limit.js';
import { logger } from '../../utils/logger.js';
import type { z } from '@hono/zod-openapi';
import type { urlStatusSchema } from './dto.js';

type UrlStatus = z.infer<typeof urlStatusSchema>;

type Variables = {
  auth: AuthContext;
};

function serializeUrl(u: {
  id: string;
  collectionId: string;
  url: string;
  title: string | null;
  status: string;
  errorMessage: string | null;
  sortOrder: number;
  addedAt: Date | null;
  questionCount?: number;
}) {
  return {
    id: u.id,
    collectionId: u.collectionId,
    url: u.url,
    title: u.title,
    status: u.status as UrlStatus,
    errorMessage: u.errorMessage,
    questionCount: u.questionCount ?? 0,
    sortOrder: u.sortOrder,
    addedAt: u.addedAt?.toISOString() ?? new Date().toISOString(),
  };
}

export const collectionUrlsModule = new OpenAPIHono<{ Variables: Variables }>();

collectionUrlsModule.openapi(listUrlsRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const result = await listUrls(userId, collectionId);
    return ctx.json(result.map(serializeUrl), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error listing URLs');
    return ctx.json({ error: 'Failed to list URLs' }, 500);
  }
});

collectionUrlsModule.openapi(addUrlRoute, async (ctx) => {
  try {
    const { userId, isGuest } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const { url } = ctx.req.valid('json');
    await checkGuestGenerationLimit(isGuest, userId);
    const { collectionUrl, questionsPerArticle, difficulty } = await addUrl(userId, collectionId, url);

    // Enqueue generation job
    jobQueue.enqueue(userId, {
      collectionUrlId: collectionUrl.id,
      collectionId,
      url: collectionUrl.url,
      questionsPerArticle,
      difficulty,
    });

    return ctx.json(serializeUrl(collectionUrl), 201);
  } catch (error) {
    if (error instanceof ForbiddenException) {
      return ctx.json({ error: error.message }, 403);
    }
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    if (error instanceof ConflictException) {
      return ctx.json({ error: error.message }, 409);
    }
    logger.error({ error }, 'Error adding URL');
    return ctx.json({ error: 'Failed to add URL' }, 500);
  }
});

collectionUrlsModule.openapi(importUrlsRoute, async (ctx) => {
  try {
    const { userId, isGuest } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const { urls } = ctx.req.valid('json');
    await checkGuestGenerationLimit(isGuest, userId, urls.length);
    const { inserted, skipped, questionsPerArticle, difficulty } = await importUrls(userId, collectionId, urls);

    for (const u of inserted) {
      jobQueue.enqueue(userId, {
        collectionUrlId: u.id,
        collectionId,
        url: u.url,
        questionsPerArticle,
        difficulty,
      });
    }

    return ctx.json({ imported: inserted.map(serializeUrl), skipped }, 201);
  } catch (error) {
    if (error instanceof ForbiddenException) {
      return ctx.json({ error: error.message }, 403);
    }
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error importing URLs');
    return ctx.json({ error: 'Failed to import URLs' }, 500);
  }
});

collectionUrlsModule.openapi(removeUrlRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { id } = ctx.req.valid('param');
    const result = await removeUrl(userId, id);
    return ctx.json(serializeUrl(result), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error removing URL');
    return ctx.json({ error: 'Failed to remove URL' }, 500);
  }
});

collectionUrlsModule.openapi(retryUrlRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { id } = ctx.req.valid('param');
    const { collectionUrl, questionsPerArticle, difficulty } = await retryUrl(userId, id);

    jobQueue.enqueue(userId, {
      collectionUrlId: collectionUrl.id,
      collectionId: collectionUrl.collectionId,
      url: collectionUrl.url,
      questionsPerArticle,
      difficulty,
    });

    return ctx.json(serializeUrl(collectionUrl), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error retrying URL');
    return ctx.json({ error: 'Failed to retry URL' }, 500);
  }
});

// Static paths before parameterized routes
collectionUrlsModule.openapi(reorderUrlsRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const { orderedIds } = ctx.req.valid('json');
    const result = await reorderUrls(userId, collectionId, orderedIds);
    return ctx.json(result.map(serializeUrl), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error reordering URLs');
    return ctx.json({ error: 'Failed to reorder URLs' }, 500);
  }
});

collectionUrlsModule.openapi(regenerateAllRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { collectionId } = ctx.req.valid('param');
    const { urls, questionsPerArticle, difficulty } = await regenerateAll(userId, collectionId);

    for (const u of urls) {
      jobQueue.enqueue(userId, {
        collectionUrlId: u.id,
        collectionId,
        url: u.url,
        questionsPerArticle,
        difficulty,
      });
    }

    return ctx.json(urls.map((u) => serializeUrl({ ...u, questionCount: 0 })), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error regenerating URLs');
    return ctx.json({ error: 'Failed to regenerate URLs' }, 500);
  }
});
