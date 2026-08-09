/**
 * Thin fetch wrapper around the backend API (see /backend and /docs/openapi.yaml).
 * Handles the { code, message, data } envelope, auth header injection, and
 * typed errors so screens can just `await` a typed result.
 */

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3030';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Envelope<T> = { code: number; message: string; data: T };
type ErrorEnvelope = { code: number; error: string; message: string; details?: unknown };

let accessToken: string | null = null;

/** Called once after login/refresh so subsequent requests are authenticated. */
export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  skipAuth?: boolean;
};

function buildUrl(path: string, query?: RequestOptions['query']) {
  const url = new URL(path, API_BASE_URL);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, skipAuth } = options;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (!skipAuth && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(buildUrl(path, query), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const json = (await response.json().catch(() => null)) as
    | Envelope<T>
    | ErrorEnvelope
    | null;

  if (!response.ok || !json || 'error' in json) {
    const err = json as ErrorEnvelope | null;
    throw new ApiError(
      response.status,
      err?.error ?? 'UNKNOWN_ERROR',
      err?.message ?? `Request failed with status ${response.status}`,
      err?.details,
    );
  }

  return (json as Envelope<T>).data;
}
