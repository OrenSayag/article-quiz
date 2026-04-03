import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import type { AuthContext } from '../../middleware/require-auth.js';
import { eventBus, type UrlStatusChangedEvent, type CollectionStatusChangedEvent, type NotificationCreatedEvent, type RepoAnalysisProgressEvent } from '../../services/event-bus.js';
import { logger } from '../../utils/logger.js';

type Variables = {
  auth: AuthContext;
};

export const eventsModule = new Hono<{ Variables: Variables }>();

eventsModule.get('/', async (ctx) => {
  const { userId } = ctx.get('auth');

  return streamSSE(ctx, async (stream) => {
    let id = 0;

    const onUrlStatus = (event: UrlStatusChangedEvent) => {
      if (event.userId !== userId) return;
      stream.writeSSE({
        event: 'url_status_changed',
        data: JSON.stringify(event),
        id: String(++id),
      }).catch(() => {});
    };

    const onCollectionStatus = (event: CollectionStatusChangedEvent) => {
      if (event.userId !== userId) return;
      stream.writeSSE({
        event: 'collection_status_changed',
        data: JSON.stringify(event),
        id: String(++id),
      }).catch(() => {});
    };

    const onRepoAnalysis = (event: RepoAnalysisProgressEvent) => {
      if (event.userId !== userId) return;
      stream.writeSSE({
        event: 'repo_analysis_progress',
        data: JSON.stringify(event),
        id: String(++id),
      }).catch(() => {});
    };

    const onNotification = (event: NotificationCreatedEvent) => {
      if (event.userId !== userId) return;
      stream.writeSSE({
        event: 'notification_created',
        data: JSON.stringify(event.notification),
        id: String(++id),
      }).catch(() => {});
    };

    const removeUrlListener = eventBus.onUrlStatusChanged(onUrlStatus);
    const removeCollectionListener = eventBus.onCollectionStatusChanged(onCollectionStatus);
    const removeRepoAnalysisListener = eventBus.onRepoAnalysisProgress(onRepoAnalysis);
    const removeNotificationListener = eventBus.onNotificationCreated(onNotification);

    logger.debug({ userId }, 'SSE client connected');

    // Heartbeat to keep connection alive
    const heartbeat = setInterval(() => {
      stream.writeSSE({
        event: 'heartbeat',
        data: '',
        id: String(++id),
      }).catch(() => {});
    }, 30_000);

    stream.onAbort(() => {
      clearInterval(heartbeat);
      removeUrlListener();
      removeCollectionListener();
      removeRepoAnalysisListener();
      removeNotificationListener();
      logger.debug({ userId }, 'SSE client disconnected');
    });

    // Keep stream alive until aborted
    while (true) {
      await new Promise((resolve) => setTimeout(resolve, 60_000));
    }
  });
});
