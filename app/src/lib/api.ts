// Thin client for the FastAPI backend. All game rules live on the server;
// the app only sends what the player does and renders what comes back.

// Production API by default; set EXPO_PUBLIC_API_URL (e.g. in app/.env) to point at a local server.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://heritage-api.halacreative.com').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function apiFetch<T>(path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, describeError(body) ?? `Request failed (${res.status})`);
  }
  return body as T;
}

function describeError(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('detail' in body)) return null;
  const detail = (body as { detail: unknown }).detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg).replace(/^Value error, /, '');
  return null;
}

export type User = {
  id: string;
  email: string | null;
  phone: string | null;
  display_name: string;
  created_at: string;
};

type Token = { access_token: string };

export const api = {
  login: (identifier: string, password: string) =>
    apiFetch<Token>('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) }),
  register: (body: { email?: string; phone?: string; password: string; display_name: string }) =>
    apiFetch<Token>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: (token: string) => apiFetch<User>('/auth/me', { token }),
};
