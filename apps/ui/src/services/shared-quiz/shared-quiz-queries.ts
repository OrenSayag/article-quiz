import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type { SharedQuiz, ShareInfo, CreateShareResponse } from './shared-quiz-types';

export const useGetSharedQuiz = (token: string) => {
  return useQuery({
    queryKey: ['shared-quiz', token] as const,
    queryFn: () =>
      apiClient.get<SharedQuiz>(`/shared/${token}`, { skipAuthRedirect: true }),
    enabled: !!token,
    retry: false,
  });
};

export const useGetShareInfo = (collectionId: string, enabled: boolean) => {
  return useQuery({
    queryKey: ['share-info', collectionId] as const,
    queryFn: () =>
      apiClient.get<ShareInfo>(`/collections/${collectionId}/share`),
    enabled,
    retry: false,
  });
};

export const useCreateShare = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { collectionId: string; collectionUrlId?: string }) =>
      apiClient.post<CreateShareResponse>(
        `/collections/${data.collectionId}/share`,
        data.collectionUrlId ? { collectionUrlId: data.collectionUrlId } : undefined,
      ),
    onSuccess: (_data, { collectionId }) => {
      queryClient.invalidateQueries({ queryKey: ['share-info', collectionId] });
    },
  });
};

export const useRevokeShare = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (collectionId: string) =>
      apiClient.delete(`/collections/${collectionId}/share`),
    onSuccess: (_data, collectionId) => {
      queryClient.invalidateQueries({ queryKey: ['share-info', collectionId] });
    },
  });
};
