import { useMutation } from '@tanstack/react-query';
import { updatePreferences, type UpdatePreferencesRequest } from '@/services/auth/auth-api';

export const useUpdatePreferences = () => {
  return useMutation({
    mutationFn: (data: UpdatePreferencesRequest) => updatePreferences(data),
  });
};
