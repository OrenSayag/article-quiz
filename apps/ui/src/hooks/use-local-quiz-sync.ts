import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from './use-online-status';
import type { SyncAnswersResponse } from '@/services/quiz';
import { apiClient } from '@/services/api/api-client';

const STORAGE_PREFIX = 'quiz_offline_';

interface OfflineAnswer {
  questionId: string;
  selectedIndex: number;
}

interface OfflineBuffer {
  attemptId: string;
  answers: OfflineAnswer[];
}

function storageKey(attemptId: string) {
  return `${STORAGE_PREFIX}${attemptId}`;
}

export function saveOfflineAnswer(
  attemptId: string,
  questionId: string,
  selectedIndex: number,
) {
  try {
    const raw = localStorage.getItem(storageKey(attemptId));
    const buffer: OfflineBuffer = raw
      ? JSON.parse(raw)
      : { attemptId, answers: [] };

    // Don't duplicate
    if (buffer.answers.some((a) => a.questionId === questionId)) return;

    buffer.answers.push({ questionId, selectedIndex });
    localStorage.setItem(storageKey(attemptId), JSON.stringify(buffer));
  } catch {
    // localStorage full or unavailable
  }
}

export function loadOfflineAnswers(attemptId: string): OfflineAnswer[] {
  try {
    const raw = localStorage.getItem(storageKey(attemptId));
    if (!raw) return [];
    const buffer = JSON.parse(raw) as OfflineBuffer;
    return buffer.answers;
  } catch {
    return [];
  }
}

export function clearOfflineAnswers(attemptId: string) {
  try {
    localStorage.removeItem(storageKey(attemptId));
  } catch {
    // Ignore
  }
}

/**
 * Hook that syncs offline quiz answers when connectivity is restored.
 */
export function useLocalQuizSync(
  attemptId: string | null,
  onSynced?: (response: SyncAnswersResponse) => void,
) {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();
  const prevOnline = useRef(isOnline);
  const isSyncing = useRef(false);

  const syncPendingAnswers = useCallback(async () => {
    if (!attemptId || isSyncing.current) return;

    const pending = loadOfflineAnswers(attemptId);
    if (pending.length === 0) return;

    isSyncing.current = true;
    try {
      const response = await apiClient.patch<SyncAnswersResponse>(
        `/quiz-attempts/${attemptId}/sync`,
        { answers: pending },
      );

      clearOfflineAnswers(attemptId);
      toast.success(t('offline.reconnected'));
      onSynced?.(response);
    } catch {
      toast.error(t('offline.syncFailed'));
    } finally {
      isSyncing.current = false;
    }
  }, [attemptId, t, onSynced]);

  // Sync when coming back online
  useEffect(() => {
    if (isOnline && !prevOnline.current && attemptId) {
      syncPendingAnswers();
    }
    prevOnline.current = isOnline;
  }, [isOnline, attemptId, syncPendingAnswers]);

  return { isOnline, syncPendingAnswers };
}
