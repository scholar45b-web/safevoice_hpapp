const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let authToken: string | null = null;
export function setApiToken(token: string | null): void {
  authToken = token;
}
export function getApiToken(): string | null {
  return authToken;
}
export function apiConfigured(): boolean {
  return BASE_URL.length > 0;
}
export function apiUrl(path: string): string {
  return `${BASE_URL}${path}`;
}

/** JSON request with a timeout, so a weak rural signal fails fast instead of hanging. */
export async function api<T>(path: string, init: RequestInit = {}, timeoutMs = 15000): Promise<T> {
  if (!BASE_URL) throw new ApiError(0, 'Server address is not set (EXPO_PUBLIC_API_URL)');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const isForm = typeof FormData !== 'undefined' && init.body instanceof FormData;
    const res = await fetch(apiUrl(path), {
      ...init,
      signal: controller.signal,
      headers: {
        ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(init.headers ?? {}),
      },
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
    return body as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, 'Cannot reach the SafeVoice server');
  } finally {
    clearTimeout(timer);
  }
}
