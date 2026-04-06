import { z } from '@hono/zod-openapi';

export { errorResponseSchema } from '../common/dto.js';

export const attemptIdParamSchema = z.object({
  attemptId: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const collectionIdParamSchema = z.object({
  collectionId: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const startQuizRequestSchema = z.object({
  collectionUrlId: z.string().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const currentAttemptQuerySchema = z.object({
  collectionUrlId: z.string().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

const sourceFileSchema = z.object({
  path: z.string(),
  githubUrl: z.string(),
  supported: z.boolean().optional(),
});

const questionSnapshotSchema = z.object({
  id: z.string(),
  text: z.string(),
  options: z.array(z.string()),
  correctIndex: z.number(),
  explanation: z.string(),
  sourceQuote: z.string(),
  sourceUrl: z.string(),
  sourceFiles: z.array(sourceFileSchema).optional(),
  urlTitle: z.string().optional(),
});

const safeQuestionSchema = z.object({
  id: z.string(),
  text: z.string(),
  options: z.array(z.string()),
  sourceUrl: z.string(),
  sourceFiles: z.array(sourceFileSchema).optional(),
});

const answerSchema = z.object({
  questionId: z.string(),
  selectedIndex: z.number(),
  correct: z.boolean(),
});

const attemptStatusSchema = z.enum(['in_progress', 'completed', 'abandoned']);

export const startQuizResponseSchema = z.object({
  id: z.string(),
  collectionId: z.string(),
  questionsSnapshot: z.array(safeQuestionSchema),
  answers: z.array(answerSchema),
  total: z.number(),
  status: attemptStatusSchema,
  startedAt: z.string(),
});

export const submitAnswerRequestSchema = z.object({
  questionId: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  selectedIndex: z.number().int().min(0).max(3).openapi({ example: 1 }),
});

export const submitAnswerResponseSchema = z.object({
  correct: z.boolean(),
  correctIndex: z.number(),
  explanation: z.string(),
  sourceQuote: z.string(),
});

export const completeQuizResponseSchema = z.object({
  id: z.string(),
  collectionId: z.string(),
  questionsSnapshot: z.array(questionSnapshotSchema),
  answers: z.array(answerSchema),
  score: z.number(),
  total: z.number(),
  status: attemptStatusSchema,
  startedAt: z.string(),
  completedAt: z.string(),
});

const questionWithDeepExplanationSchema = questionSnapshotSchema.extend({
  deepExplanation: z.string().nullable(),
});

export const getAttemptResponseSchema = z.object({
  id: z.string(),
  collectionId: z.string(),
  questionsSnapshot: z.array(questionWithDeepExplanationSchema),
  answers: z.array(answerSchema),
  score: z.number().nullable(),
  total: z.number(),
  status: attemptStatusSchema,
  startedAt: z.string(),
  completedAt: z.string().nullable(),
});

export const deepExplainRequestSchema = z.object({
  questionId: z.string().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
});

export const deepExplainResponseSchema = z.object({
  explanation: z.string(),
});

export const syncAnswersRequestSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedIndex: z.number().int().min(0).max(3),
    }),
  ).min(1).openapi({ description: 'Answers collected offline to sync with server' }),
});

export const syncAnswersResponseSchema = z.object({
  synced: z.number(),
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedIndex: z.number(),
      correct: z.boolean(),
      correctIndex: z.number(),
      explanation: z.string(),
      sourceQuote: z.string(),
    }),
  ),
});

const answeredQuestionSchema = z.object({
  questionId: z.string(),
  selectedIndex: z.number(),
  correct: z.boolean(),
  correctIndex: z.number(),
  explanation: z.string(),
  sourceQuote: z.string(),
});

export const getCurrentAttemptResponseSchema = z.object({
  id: z.string(),
  collectionId: z.string(),
  questionsSnapshot: z.array(safeQuestionSchema),
  answeredQuestions: z.array(answeredQuestionSchema),
  total: z.number(),
  status: z.literal('in_progress'),
  startedAt: z.string(),
});

export type QuestionSnapshot = z.infer<typeof questionSnapshotSchema>;
export type Answer = z.infer<typeof answerSchema>;
export type SubmitAnswerRequest = z.infer<typeof submitAnswerRequestSchema>;
export type DeepExplainRequest = z.infer<typeof deepExplainRequestSchema>;
