import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type {
  ListFeedbackResponse,
  CreateFeedbackRequest,
  CreateFeedbackResponse,
} from './feedback-types';

export const feedbackKeys = {
  all: ['feedback'] as const,
  list: (status?: string) => [...feedbackKeys.all, { status }] as const,
};

export function useFeedbackList(status?: string) {
  return useQuery({
    queryKey: feedbackKeys.list(status),
    queryFn: () =>
      apiClient.get<ListFeedbackResponse>(
        status ? `/feedback?status=${status}` : '/feedback',
      ),
  });
}

export function useSubmitFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateFeedbackRequest) =>
      apiClient.post<CreateFeedbackResponse>('/feedback', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: feedbackKeys.all });
    },
  });
}

export function useUpdateFeedbackStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiClient.patch(`/feedback/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: feedbackKeys.all });
    },
  });
}
