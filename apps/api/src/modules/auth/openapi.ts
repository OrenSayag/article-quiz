import { createRoute } from '@hono/zod-openapi';
import {
  loginRequestSchema,
  registerRequestSchema,
  messageResponseSchema,
  errorResponseSchema,
} from './dto.js';

export const loginRoute = createRoute({
  method: 'post',
  path: '/login',
  request: {
    body: {
      content: {
        'application/json': { schema: loginRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: messageResponseSchema } },
      description: 'Login successful',
    },
    401: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Invalid credentials',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Closed beta — email not allowed',
    },
    429: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Rate limited',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Authentication'],
  summary: 'Login with email and password',
  description: 'Authenticates a user with email and password credentials',
});

export const registerRoute = createRoute({
  method: 'post',
  path: '/register',
  request: {
    body: {
      content: {
        'application/json': { schema: registerRequestSchema },
      },
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: messageResponseSchema } },
      description: 'User registered successfully',
    },
    403: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Closed beta — email not allowed',
    },
    409: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Email already registered',
    },
    429: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Rate limited',
    },
    500: {
      content: { 'application/json': { schema: errorResponseSchema } },
      description: 'Internal server error',
    },
  },
  tags: ['Authentication'],
  summary: 'Register a new user',
  description: 'Creates a new user account with email and password',
});
