import { apiRequest, setAccessToken } from '../client';
import type { AuthTokens, User } from '../types';

export async function login(email: string, password: string): Promise<AuthTokens> {
  const tokens = await apiRequest<AuthTokens>('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });
  setAccessToken(tokens.access_token);
  return tokens;
}

export async function register(input: {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role?: 'parent' | 'teacher' | 'patient' | 'doctor';
}): Promise<AuthTokens> {
  const tokens = await apiRequest<AuthTokens>('/auth/register', {
    method: 'POST',
    body: input,
    skipAuth: true,
  });
  setAccessToken(tokens.access_token);
  return tokens;
}

export function refreshAccessToken(refreshToken: string) {
  return apiRequest<{ access_token: string; token_type: 'Bearer'; expires_in: string }>(
    '/auth/refresh',
    { method: 'POST', body: { refresh_token: refreshToken }, skipAuth: true },
  );
}

export function getCurrentUser() {
  return apiRequest<User>('/auth/me');
}

export function logout() {
  setAccessToken(null);
}
