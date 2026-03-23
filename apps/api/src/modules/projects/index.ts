import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import {
  listProjectsRoute,
  createProjectRoute,
  updateProjectRoute,
  deleteProjectRoute,
} from './openapi.js';
import { listProjects } from './methods/list-projects.js';
import { createProject } from './methods/create-project.js';
import { updateProject } from './methods/update-project.js';
import { deleteProject } from './methods/delete-project.js';
import { NotFoundException } from '../../utils/exceptions.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

function serializeProject(p: {
  id: string;
  userId: string;
  name: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}) {
  return {
    id: p.id,
    userId: p.userId,
    name: p.name,
    createdAt: p.createdAt?.toISOString() ?? new Date().toISOString(),
    updatedAt: p.updatedAt?.toISOString() ?? new Date().toISOString(),
  };
}

export const projects = new OpenAPIHono<{ Variables: Variables }>();

projects.openapi(listProjectsRoute, async (c) => {
  const { userId } = c.get('auth');
  const result = await listProjects(userId);
  return c.json(result.map(serializeProject), 200);
});

projects.openapi(createProjectRoute, async (c) => {
  try {
    const { userId } = c.get('auth');
    const body = c.req.valid('json');
    const project = await createProject(userId, body);
    return c.json(serializeProject(project), 201);
  } catch (error) {
    logger.error({ error }, 'Error creating project');
    return c.json({ error: 'Failed to create project' }, 500);
  }
});

projects.openapi(updateProjectRoute, async (c) => {
  try {
    const { userId } = c.get('auth');
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    const project = await updateProject(userId, id, body);
    return c.json(serializeProject(project), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return c.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error updating project');
    return c.json({ error: 'Failed to update project' }, 500);
  }
});

projects.openapi(deleteProjectRoute, async (c) => {
  try {
    const { userId } = c.get('auth');
    const { id } = c.req.valid('param');
    const project = await deleteProject(userId, id);
    return c.json(serializeProject(project), 200);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return c.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error deleting project');
    return c.json({ error: 'Failed to delete project' }, 500);
  }
});
