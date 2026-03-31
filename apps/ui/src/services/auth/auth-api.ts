import { apiClient } from '@/services/api/api-client';
import type { LoginResponse, RegisterResponse, MeResponse, GuestLoginResponse } from './auth-types';

export interface UpdatePreferencesRequest {
  lastProjectId?: string;
  lastCollectionId?: string | null;
}

export interface UpdatePreferencesResponse {
  defaultProjectId: string | null;
  lastCollectionId: string | null;
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return apiClient.post<LoginResponse>('/auth/login', { email, password }, { skipAuthRedirect: true });
}

export function register(data: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}): Promise<RegisterResponse> {
  return apiClient.post<RegisterResponse>('/auth/register', data, { skipAuthRedirect: true });
}

export function getMe(options?: { skipAuthRedirect?: boolean }): Promise<MeResponse> {
  return apiClient.get<MeResponse>('/user/me', options);
}

export function guestLogin(guestId: string): Promise<GuestLoginResponse> {
  return apiClient.post<GuestLoginResponse>('/guest/login', { guestId }, { skipAuthRedirect: true });
}

export function updatePreferences(data: UpdatePreferencesRequest): Promise<UpdatePreferencesResponse> {
  return apiClient.patch<UpdatePreferencesResponse>('/user/preferences', data);
}

export interface ConvertGuestRequest {
  email: string;
  password: string;
  firstName: string;
  lastName?: string;
}

export function convertGuest(data: ConvertGuestRequest): Promise<MeResponse> {
  return apiClient.post<MeResponse>('/user/convert', data);
}

export async function logout(): Promise<void> {
  const res = await fetch('/api/auth/csrf', { credentials: 'include' });
  const { csrfToken } = await res.json();
  await fetch('/api/auth/signout', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ csrfToken }),
  });
}
