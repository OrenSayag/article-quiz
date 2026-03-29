import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type { ListHistoryResponse, StatsResponse } from './history-types';

export const historyQueries = {
  list: (collectionId?: string) => ({
    queryKey: ['history', collectionId ?? 'all'] as const,
    queryFn: () => {
      const params = collectionId ? `?collectionId=${collectionId}` : '';
      return apiClient.get<ListHistoryResponse>(`/history${params}`);
    },
  }),
  stats: () => ({
    queryKey: ['history', 'stats'] as const,
    queryFn: () => apiClient.get<StatsResponse>('/history/stats'),
  }),
};

export const useHistory = (collectionId?: string) => {
  return useQuery(historyQueries.list(collectionId));
};

export const useStats = () => {
  return useQuery(historyQueries.stats());
};
