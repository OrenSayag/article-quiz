import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/api-client.js';
import type { ModulesResponse } from './repo-types.js';

export function useModules(collectionId: string | undefined) {
  return useQuery({
    queryKey: ['repo-modules', collectionId],
    queryFn: () =>
      apiClient.get<ModulesResponse>(
        `/collections/${collectionId}/repo/modules`,
      ),
    enabled: !!collectionId,
  });
}

export function useAnalyzeRepo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      collectionId,
      repoUrl,
    }: {
      collectionId: string;
      repoUrl: string;
    }) =>
      apiClient.post<{ status: string; collectionId: string }>(
        `/collections/${collectionId}/repo/analyze`,
        { repoUrl },
      ),
    onSuccess: (_data, { collectionId }) => {
      // Refetch collection to pick up analysisStatus = 'analyzing'
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.invalidateQueries({
        queryKey: ['repo-modules', collectionId],
      });
    },
  });
}

export function useReorderModules() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      collectionId,
      orderedIds,
    }: {
      collectionId: string;
      orderedIds: string[];
    }) =>
      apiClient.put<{ success: boolean }>(
        `/collections/${collectionId}/repo/modules/reorder`,
        { orderedIds },
      ),
    onSuccess: (_data, { collectionId }) => {
      queryClient.invalidateQueries({
        queryKey: ['repo-modules', collectionId],
      });
    },
  });
}

export function useDeleteModule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      collectionId,
      moduleId,
    }: {
      collectionId: string;
      moduleId: string;
    }) =>
      apiClient.delete<{ success: boolean }>(
        `/collections/${collectionId}/repo/modules/${moduleId}`,
      ),
    onSuccess: (_data, { collectionId }) => {
      queryClient.invalidateQueries({
        queryKey: ['repo-modules', collectionId],
      });
    },
  });
}

export function useGenerateModuleQuizzes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      collectionId,
      moduleIds,
    }: {
      collectionId: string;
      moduleIds?: string[];
    }) =>
      apiClient.post<{ queued: number }>(
        `/collections/${collectionId}/repo/generate`,
        moduleIds ? { moduleIds } : {},
      ),
    onSuccess: (_data, { collectionId }) => {
      queryClient.invalidateQueries({
        queryKey: ['repo-modules', collectionId],
      });
      queryClient.invalidateQueries({
        queryKey: ['collection-urls', collectionId],
      });
    },
  });
}
