import { OpenAPIHono } from '@hono/zod-openapi';
import type { AuthContext } from '../../middleware/require-auth.js';
import { getStatusRoute, dismissRoute } from './openapi.js';
import { getOnboardingStatus } from './methods/get-status.js';
import { dismissOnboarding } from './methods/dismiss.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

export const onboardingModule = new OpenAPIHono<{ Variables: Variables }>();

onboardingModule.openapi(getStatusRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    const result = await getOnboardingStatus(userId);
    return ctx.json(result, 200);
  } catch (error) {
    logger.error({ error }, 'Error getting onboarding status');
    return ctx.json({ error: 'Failed to get onboarding status' }, 500);
  }
});

onboardingModule.openapi(dismissRoute, async (ctx) => {
  try {
    const { userId } = ctx.get('auth');
    await dismissOnboarding(userId);
    return ctx.json({ success: true }, 200);
  } catch (error) {
    logger.error({ error }, 'Error dismissing onboarding');
    return ctx.json({ error: 'Failed to dismiss onboarding' }, 500);
  }
});
