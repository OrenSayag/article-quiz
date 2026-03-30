import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

const onboardingStepSchema = z.object({
  key: z.string(),
  label: z.string(),
  completed: z.boolean(),
});

export const onboardingStatusResponseSchema = z.object({
  steps: z.array(onboardingStepSchema),
  dismissed: z.boolean(),
  allCompleted: z.boolean(),
});

export const dismissResponseSchema = z.object({
  success: z.boolean(),
});
