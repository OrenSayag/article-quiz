import { executeGenerateQuizJob, type GenerateQuizJobData } from './generate-quiz-job.js';
import { logger } from '../utils/logger.js';

interface QueueEntry {
  userId: string;
  data: GenerateQuizJobData;
}

class JobQueue {
  private queues = new Map<string, QueueEntry[]>();
  private processing = new Set<string>();

  enqueue(userId: string, data: GenerateQuizJobData) {
    const queue = this.queues.get(userId) ?? [];
    queue.push({ userId, data });
    this.queues.set(userId, queue);

    if (!this.processing.has(userId)) {
      this.processNext(userId);
    }
  }

  private async processNext(userId: string) {
    const queue = this.queues.get(userId);
    if (!queue || queue.length === 0) {
      this.processing.delete(userId);
      this.queues.delete(userId);
      return;
    }

    this.processing.add(userId);
    const entry = queue.shift()!;

    try {
      await executeGenerateQuizJob(entry.userId, entry.data);
    } catch (error) {
      logger.error({ error, userId, url: entry.data.url }, 'Unexpected job queue error');
    }

    // Process next job in queue
    this.processNext(userId);
  }
}

export const jobQueue = new JobQueue();
