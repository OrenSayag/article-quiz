import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const loginRequestSchema = z.object({
  email: z.string().email().openapi({ example: 'user@example.com' }),
  password: z.string().min(1).openapi({ example: 'password123' }),
});

export const registerRequestSchema = z.object({
  email: z.string().email().openapi({ example: 'user@example.com' }),
  password: z.string().min(6).openapi({ example: 'password123' }),
  firstName: z.string().min(1).openapi({ example: 'John' }),
  lastName: z.string().min(1).openapi({ example: 'Doe' }),
});

export const messageResponseSchema = z.object({
  message: z.string().openapi({ example: 'Success' }),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type RegisterRequest = z.infer<typeof registerRequestSchema>;
