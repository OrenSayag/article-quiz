import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SSEClient } from './sse-client';
import type { CollectionUrl } from '@/services/collection-urls';
import type { Notification } from '@/services/notifications';

interface UrlStatusEvent {
  collectionId: string;
  urlId: string;
  status: string;
  title?: string;
  questionCount?: number;
  errorMessage?: string;
}

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function useSSESync() {
  const queryClient = useQueryClient();
  const clientRef = useRef<SSEClient | null>(null);

  useEffect(() => {
    const client = new SSEClient();
    clientRef.current = client;

    const removeHandler = client.onEvent((eventType, data) => {
      if (eventType === 'url_status_changed') {
        const event = data as UrlStatusEvent;

        // Targeted cache update
        queryClient.setQueryData<CollectionUrl[]>(
          ['collection-urls', event.collectionId],
          (old) => {
            if (!old) return old;
            return old.map((u) =>
              u.id === event.urlId
                ? {
                    ...u,
                    status: event.status as CollectionUrl['status'],
                    title: event.title ?? u.title,
                    questionCount: event.questionCount ?? u.questionCount,
                    errorMessage: event.errorMessage ?? null,
                  }
                : u,
            );
          },
        );
      }

      if (eventType === 'collection_status_changed') {
        queryClient.invalidateQueries({ queryKey: ['collections'] });
      }

      if (eventType === 'repo_analysis_progress') {
        const event = data as {
          collectionId: string;
          repoId: string;
          stage: string;
          moduleCount?: number;
          languageCoverage?: number;
          errorMessage?: string;
        };

        // Update the repo analysis progress in query cache
        queryClient.setQueryData(
          ['repo-analysis-progress', event.collectionId],
          event,
        );

        // When complete, refetch modules
        if (event.stage === 'complete') {
          queryClient.invalidateQueries({
            queryKey: ['repo-modules', event.collectionId],
          });
          queryClient.invalidateQueries({
            queryKey: ['collections'],
          });
        }
      }

      if (eventType === 'notification_created') {
        const notification = data as Notification;
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
        toast(notification.message);
      }
    });

    client.connect(`${API_BASE}/events`);

    return () => {
      removeHandler();
      client.disconnect();
    };
  }, [queryClient]);
}
