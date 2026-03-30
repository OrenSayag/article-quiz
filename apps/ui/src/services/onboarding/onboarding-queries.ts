import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/api-client';
import type { OnboardingStatus } from './onboarding-types';

export const onboardingQueries = {
  status: () => ({
    queryKey: ['onboarding'] as const,
    queryFn: () => apiClient.get<OnboardingStatus>('/onboarding/status'),
  }),
};

export const useOnboardingStatus = () => {
  return useQuery(onboardingQueries.status());
};

export const useDismissOnboarding = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.post('/onboarding/dismiss'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboarding'] });
    },
  });
};
