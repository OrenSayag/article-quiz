import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type { Template, CloneTemplateResponse } from './template-types';

export const templateQueries = {
  list: () => ({
    queryKey: ['templates'] as const,
    queryFn: () => apiClient.get<Template[]>('/templates'),
    staleTime: 5 * 60_000,
  }),
};

export const useTemplates = () => {
  return useQuery(templateQueries.list());
};

export const useCloneTemplate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { templateId: string; projectId: string }) =>
      apiClient.post<CloneTemplateResponse>(
        `/templates/${data.templateId}/clone`,
        { projectId: data.projectId },
      ),
    onSuccess: (_data, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: ['collections', projectId] });
    },
  });
};
