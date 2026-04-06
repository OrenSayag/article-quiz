import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type {
  QuizAttempt,
  SubmitAnswerResponse,
  ReviewAttempt,
  DeepExplanation,
  CurrentAttemptResponse,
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

export const useCheckCurrentAttempt = () => {
  return useMutation({
    mutationFn: (collectionId: string) =>
      apiClient.get<CurrentAttemptResponse>(
        `/collections/${collectionId}/quiz/current`,
      ),
  });
};

export const useGetCurrentAttempt = (collectionId: string, enabled: boolean) => {
  return useQuery({
    queryKey: ['quiz-current', collectionId] as const,
    queryFn: () =>
      apiClient.get<CurrentAttemptResponse>(
        `/collections/${collectionId}/quiz/current`,
      ),
    enabled,
    retry: false,
  });
};

export const useStartQuiz = () => {
  return useMutation({
    mutationFn: (data: { collectionId: string; collectionUrlId?: string }) =>
      apiClient.post<QuizAttempt>(
        `/collections/${data.collectionId}/quiz/start`,
        data.collectionUrlId ? { collectionUrlId: data.collectionUrlId } : undefined,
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

export interface SyncAnswerInput {
  questionId: string;
  selectedIndex: number;
}

export interface SyncAnswerResult {
  questionId: string;
  selectedIndex: number;
  correct: boolean;
  correctIndex: number;
  explanation: string;
  sourceQuote: string;
}

export interface SyncAnswersResponse {
  synced: number;
  answers: SyncAnswerResult[];
}

export const useSyncAnswers = () => {
  return useMutation({
    mutationFn: (data: { attemptId: string; answers: SyncAnswerInput[] }) =>
      apiClient.patch<SyncAnswersResponse>(
        `/quiz-attempts/${data.attemptId}/sync`,
        { answers: data.answers },
      ),
  });
};
