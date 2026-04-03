import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type { Collection, CollectionSourceType } from './collection-types';

export const collectionQueries = {
  list: (projectId: string) => ({
    queryKey: ['collections', projectId] as const,
    queryFn: () =>
      apiClient.get<Collection[]>(
        `/projects/${projectId}/collections`,
      ),
    enabled: !!projectId,
  }),
};

export const useCollections = (projectId: string) => {
  return useQuery(collectionQueries.list(projectId));
};

export const useCreateCollection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { projectId: string; name: string; sourceType?: CollectionSourceType }) =>
      apiClient.post<Collection>(
        `/projects/${data.projectId}/collections`,
        { name: data.name, sourceType: data.sourceType ?? 'article' },
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['collections', variables.projectId],
      });
    },
  });
};

export const useUpdateCollection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      name?: string;
      questionsPerArticle?: number;
      difficulty?: 'easy' | 'medium' | 'hard';
    }) => apiClient.patch<Collection>(`/collections/${id}`, body),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['collections', data.projectId],
      });
    },
  });
};

export const useDeleteCollection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete<Collection>(`/collections/${id}`),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['collections', data.projectId],
      });
    },
  });
};

export const useReorderCollections = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { projectId: string; orderedIds: string[] }) =>
      apiClient.patch<Collection[]>(`/collections/reorder`, data),
    onMutate: async ({ projectId, orderedIds }) => {
      await queryClient.cancelQueries({
        queryKey: ['collections', projectId],
      });
      const previous = queryClient.getQueryData<Collection[]>([
        'collections',
        projectId,
      ]);
      if (previous) {
        const reordered = orderedIds
          .map((id) => previous.find((c) => c.id === id)!)
          .filter(Boolean);
        queryClient.setQueryData(['collections', projectId], reordered);
      }
      return { previous, projectId };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ['collections', context.projectId],
          context.previous,
        );
      }
    },
    onSettled: (_data, _err, { projectId }) => {
      queryClient.invalidateQueries({
        queryKey: ['collections', projectId],
      });
    },
  });
};

export const useDuplicateCollection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<Collection>(`/collections/${id}/duplicate`),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['collections', data.projectId],
      });
    },
  });
};

export const useMoveCollection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      targetProjectId,
    }: {
      id: string;
      targetProjectId: string;
      sourceProjectId: string;
    }) =>
      apiClient.post<Collection>(`/collections/${id}/move`, {
        targetProjectId,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['collections', variables.sourceProjectId],
      });
      queryClient.invalidateQueries({
        queryKey: ['collections', variables.targetProjectId],
      });
    },
  });
};
