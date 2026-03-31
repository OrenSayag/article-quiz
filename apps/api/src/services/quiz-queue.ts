import { Queue, Worker } from 'bullmq';
import { redis } from './redis.js';
import { executeGenerateQuizJob, type GenerateQuizJobData } from './generate-quiz-job.js';
import { logger } from '../utils/logger.js';

const QUEUE_NAME = 'generate-quiz';

export interface QuizJobPayload extends GenerateQuizJobData {
  userId: string;
}

export const quizQueue = new Queue<QuizJobPayload>(QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5_000 },
    removeOnComplete: { count: 500 },
    removeOnFail: { count: 1000 },
  },
});

export const quizWorker = new Worker<QuizJobPayload>(
  QUEUE_NAME,
  async (job) => {
    const { userId, ...data } = job.data;
    await executeGenerateQuizJob(userId, data);
  },
  {
    connection: redis,
    concurrency: 5,
    limiter: {
      max: 2,
      duration: 1_000,
    },
  },
);

quizWorker.on('failed', (job, error) => {
  logger.error(
    { jobId: job?.id, url: job?.data.url, attempt: job?.attemptsMade, error },
    'Quiz generation job failed',
  );
});

quizWorker.on('completed', (job) => {
  logger.debug({ jobId: job.id, url: job.data.url }, 'Quiz generation job completed');
});
