import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type {
  QuizAttempt,
  SubmitAnswerResponse,
  ReviewAttempt,
  DeepExplanation,
} from './quiz-types';

export const quizQueries = {
  attempt: (attemptId: string) => ({
    queryKey: ['quiz-attempts', attemptId] as const,
    queryFn: () =>
      apiClient.get<ReviewAttempt>(`/quiz-attempts/${attemptId}`),
    enabled: !!attemptId,
  }),
};

export const useGetAttempt = (attemptId: string) => {
  return useQuery(quizQueries.attempt(attemptId));
};

export const useStartQuiz = () => {
  return useMutation({
    mutationFn: (collectionId: string) =>
      apiClient.post<QuizAttempt>(
        `/collections/${collectionId}/quiz/start`,
      ),
  });
};

export const useSubmitAnswer = () => {
  return useMutation({
    mutationFn: (data: {
      attemptId: string;
      questionId: string;
      selectedIndex: number;
    }) =>
      apiClient.post<SubmitAnswerResponse>(
        `/quiz-attempts/${data.attemptId}/answer`,
        { questionId: data.questionId, selectedIndex: data.selectedIndex },
      ),
  });
};

export const useCompleteQuiz = () => {
  return useMutation({
    mutationFn: (attemptId: string) =>
      apiClient.post<QuizAttempt>(
        `/quiz-attempts/${attemptId}/complete`,
      ),
  });
};

export const useDeepExplain = () => {
  return useMutation({
    mutationFn: (data: { attemptId: string; questionId: string }) =>
      apiClient.post<DeepExplanation>(
        `/quiz-attempts/${data.attemptId}/explain`,
        { questionId: data.questionId },
      ),
  });
};
