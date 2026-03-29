import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type { CollectionUrl } from './collection-url-types';

export const collectionUrlQueries = {
  list: (collectionId: string) => ({
    queryKey: ['collection-urls', collectionId] as const,
    queryFn: () =>
      apiClient.get<CollectionUrl[]>(`/collections/${collectionId}/urls`),
    enabled: !!collectionId,
  }),
};

export const useCollectionUrls = (collectionId: string) => {
  return useQuery(collectionUrlQueries.list(collectionId));
};

export const useAddUrl = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { collectionId: string; url: string }) =>
      apiClient.post<CollectionUrl>(
        `/collections/${data.collectionId}/urls`,
        { url: data.url },
      ),
    onMutate: async ({ collectionId, url }) => {
      await queryClient.cancelQueries({
        queryKey: ['collection-urls', collectionId],
      });
      const previous = queryClient.getQueryData<CollectionUrl[]>([
        'collection-urls',
        collectionId,
      ]);
      const optimistic: CollectionUrl = {
        id: `temp-${Date.now()}`,
        collectionId,
        url,
        title: null,
        status: 'processing',
        errorMessage: null,
        questionCount: 0,
        sortOrder: (previous ?? []).length,
        addedAt: new Date().toISOString(),
      };
      queryClient.setQueryData(
        ['collection-urls', collectionId],
        [...(previous ?? []), optimistic],
      );
      return { previous, collectionId };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ['collection-urls', context.collectionId],
          context.previous,
        );
      }
    },
    onSettled: (_data, _err, { collectionId }) => {
      queryClient.invalidateQueries({
        queryKey: ['collection-urls', collectionId],
      });
    },
  });
};

export const useRemoveUrl = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ urlId }: { urlId: string; collectionId: string }) =>
      apiClient.delete<CollectionUrl>(`/collection-urls/${urlId}`),
    onMutate: async ({ urlId, collectionId }) => {
      await queryClient.cancelQueries({
        queryKey: ['collection-urls', collectionId],
      });
      const previous = queryClient.getQueryData<CollectionUrl[]>([
        'collection-urls',
        collectionId,
      ]);
      queryClient.setQueryData(
        ['collection-urls', collectionId],
        (previous ?? []).filter((u) => u.id !== urlId),
      );
      return { previous, collectionId };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ['collection-urls', context.collectionId],
          context.previous,
        );
      }
    },
    onSettled: (_data, _err, { collectionId }) => {
      queryClient.invalidateQueries({
        queryKey: ['collection-urls', collectionId],
      });
    },
  });
};

export const useRetryUrl = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ urlId }: { urlId: string; collectionId: string }) =>
      apiClient.post<CollectionUrl>(`/collection-urls/${urlId}/retry`),
    onSuccess: (_data, { collectionId }) => {
      queryClient.invalidateQueries({
        queryKey: ['collection-urls', collectionId],
      });
    },
  });
};

export const useReorderUrls = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { collectionId: string; orderedIds: string[] }) =>
      apiClient.patch<CollectionUrl[]>(
        `/collections/${data.collectionId}/urls/reorder`,
        { orderedIds: data.orderedIds },
      ),
    onMutate: async ({ collectionId, orderedIds }) => {
      await queryClient.cancelQueries({
        queryKey: ['collection-urls', collectionId],
      });
      const previous = queryClient.getQueryData<CollectionUrl[]>([
        'collection-urls',
        collectionId,
      ]);
      if (previous) {
        const reordered = orderedIds
          .map((id) => previous.find((u) => u.id === id)!)
          .filter(Boolean);
        queryClient.setQueryData(['collection-urls', collectionId], reordered);
      }
      return { previous, collectionId };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ['collection-urls', context.collectionId],
          context.previous,
        );
      }
    },
    onSettled: (_data, _err, { collectionId }) => {
      queryClient.invalidateQueries({
        queryKey: ['collection-urls', collectionId],
      });
    },
  });
};

export const useImportUrls = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { collectionId: string; urls: string[] }) =>
      apiClient.post<{ imported: CollectionUrl[]; skipped: number }>(
        `/collections/${data.collectionId}/urls/import`,
        { urls: data.urls },
      ),
    onSuccess: (_data, { collectionId }) => {
      queryClient.invalidateQueries({
        queryKey: ['collection-urls', collectionId],
      });
    },
  });
};

export const useRegenerateAll = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (collectionId: string) =>
      apiClient.post<CollectionUrl[]>(
        `/collections/${collectionId}/urls/regenerate`,
      ),
    onSuccess: (_data, collectionId) => {
      queryClient.invalidateQueries({
        queryKey: ['collection-urls', collectionId],
      });
    },
  });
};
