import { Queue, Worker } from 'bullmq';
import { redis } from './redis.js';
import { executeRepoAnalysisJob } from './repo-analyzer.js';
import { logger } from '../utils/logger.js';

const QUEUE_NAME = 'repo-analysis';

export interface RepoAnalysisJobPayload {
  userId: string;
  collectionId: string;
  repoUrl: string;
}

export const repoQueue = new Queue<RepoAnalysisJobPayload>(QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5_000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 200 },
  },
});

export const repoWorker = new Worker<RepoAnalysisJobPayload>(
  QUEUE_NAME,
  async (job) => {
    await executeRepoAnalysisJob(job.data);
  },
  {
    connection: redis,
    concurrency: 2,
  },
);

repoWorker.on('failed', (job, error) => {
  logger.error(
    { jobId: job?.id, repoUrl: job?.data.repoUrl, attempt: job?.attemptsMade, error },
    'Repo analysis job failed',
  );
});

repoWorker.on('completed', (job) => {
  logger.debug({ jobId: job.id, repoUrl: job.data.repoUrl }, 'Repo analysis job completed');
});
