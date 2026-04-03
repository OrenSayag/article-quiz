import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import {
  listCollectionsRoute,
  createCollectionRoute,
  updateCollectionRoute,
  deleteCollectionRoute,
  reorderCollectionsRoute,
  duplicateCollectionRoute,
  moveCollectionRoute,
} from './openapi.js';
import { listCollections } from './methods/list-collections.js';
import { createCollection } from './methods/create-collection.js';
import { updateCollection } from './methods/update-collection.js';
import { deleteCollection } from './methods/delete-collection.js';
import { reorderCollections } from './methods/reorder-collections.js';
import { duplicateCollection } from './methods/duplicate-collection.js';
import { moveCollection } from './methods/move-collection.js';
import { NotFoundException } from '../../utils/exceptions.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

function serializeCollection(c: {
  id: string;
  projectId: string;
  name: string;
  sourceType: string;
  repoId: string | null;
  analysisStatus: string | null;
  analysisError: string | null;
  questionsPerArticle: number;
  difficulty: string;
  sortOrder: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}) {
  return {
    id: c.id,
    projectId: c.projectId,
    name: c.name,
    sourceType: c.sourceType as 'article' | 'repo',
    repoId: c.repoId,
    analysisStatus: c.analysisStatus,
    analysisError: c.analysisError,
    questionsPerArticle: c.questionsPerArticle,
    difficulty: c.difficulty as 'easy' | 'medium' | 'hard',
    sortOrder: c.sortOrder,
    createdAt: c.createdAt?.toISOString() ?? new Date().toISOString(),
    updatedAt: c.updatedAt?.toISOString() ?? new Date().toISOString(),
  };
}

export const collectionsModule = new OpenAPIHono<{ Variables: Variables }>();

collectionsModule.openapi(listCollectionsRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { projectId } = ctx.req.valid('param');
    const result = await listCollections(userId, projectId);
    return ctx.json(result.map(serializeCollection), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error listing collections');
    return ctx.json({ error: 'Failed to list collections' }, 500);
  }
});

collectionsModule.openapi(createCollectionRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { projectId } = ctx.req.valid('param');
    const body = ctx.req.valid('json');
    const collection = await createCollection(userId, projectId, body);
    return ctx.json(serializeCollection(collection), 201);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error creating collection');
    return ctx.json({ error: 'Failed to create collection' }, 500);
  }
});

// Static paths before parameterized :id routes
collectionsModule.openapi(reorderCollectionsRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const body = ctx.req.valid('json');
    const result = await reorderCollections(userId, body);
    return ctx.json(result.map(serializeCollection), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error reordering collections');
    return ctx.json({ error: 'Failed to reorder collections' }, 500);
  }
});

collectionsModule.openapi(updateCollectionRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { id } = ctx.req.valid('param');
    const body = ctx.req.valid('json');
    const collection = await updateCollection(userId, id, body);
    return ctx.json(serializeCollection(collection), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error updating collection');
    return ctx.json({ error: 'Failed to update collection' }, 500);
  }
});

collectionsModule.openapi(deleteCollectionRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { id } = ctx.req.valid('param');
    const collection = await deleteCollection(userId, id);
    return ctx.json(serializeCollection(collection), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error deleting collection');
    return ctx.json({ error: 'Failed to delete collection' }, 500);
  }
});

collectionsModule.openapi(duplicateCollectionRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { id } = ctx.req.valid('param');
    const collection = await duplicateCollection(userId, id);
    return ctx.json(serializeCollection(collection), 201);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error duplicating collection');
    return ctx.json({ error: 'Failed to duplicate collection' }, 500);
  }
});

collectionsModule.openapi(moveCollectionRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { id } = ctx.req.valid('param');
    const body = ctx.req.valid('json');
    const collection = await moveCollection(userId, id, body);
    return ctx.json(serializeCollection(collection), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error moving collection');
    return ctx.json({ error: 'Failed to move collection' }, 500);
  }
});
