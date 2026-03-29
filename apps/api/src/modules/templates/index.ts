import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import { listTemplatesRoute, cloneTemplateRoute } from './openapi.js';
import { listTemplates } from './methods/list-templates.js';
import { cloneTemplate } from './methods/clone-template.js';
import { NotFoundException } from '../../utils/exceptions.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

export const templatesModule = new OpenAPIHono<{ Variables: Variables }>();

templatesModule.openapi(listTemplatesRoute, async (ctx) => {
  try {
    const result = await listTemplates();
    return ctx.json(result, 200);
  } catch (error) {
    logger.error({ error }, 'Error listing templates');
    return ctx.json({ error: 'Failed to list templates' }, 500);
  }
});

templatesModule.openapi(cloneTemplateRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const { id } = ctx.req.valid('param');
    const { projectId } = ctx.req.valid('json');
    const result = await cloneTemplate(userId, id, projectId);
    return ctx.json(result, 201);
  } catch (error) {
    if (error instanceof NotFoundException) {
      return ctx.json({ error: error.message }, 404);
    }
    logger.error({ error }, 'Error cloning template');
    return ctx.json({ error: 'Failed to clone template' }, 500);
  }
});
