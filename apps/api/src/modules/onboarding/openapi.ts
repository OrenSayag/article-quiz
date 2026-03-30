import { createRoute } from '@hono/zod-openapi';
import {
  onboardingStatusResponseSchema,
  dismissResponseSchema,
  errorResponseSchema,
} from './dto.js';

export const getStatusRoute = createRoute({
  method: 'get',
  path: '/onboarding/status',
  responses: {
    200: {
      content: { 'application/json': { schema: onboardingStatusResponseSchema } },
      description: 'Onboarding status with computed steps',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Onboarding'],
  summary: 'Get onboarding status',
  description: 'Returns onboarding checklist steps computed from user data',
});

export const dismissRoute = createRoute({
  method: 'post',
  path: '/onboarding/dismiss',
  responses: {
    200: {
      content: { 'application/json': { schema: dismissResponseSchema } },
      description: 'Onboarding dismissed',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Onboarding'],
  summary: 'Dismiss onboarding',
  description: 'Dismisses the onboarding checklist for the authenticated user',
});
