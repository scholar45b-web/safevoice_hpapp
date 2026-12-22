/** Built-in address (if the app was built with one); the Connect to server screen can change it on the phone. */
let BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');
export function setApiBase(url: string | null): void {
  BASE_URL = (url ?? process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');
}
export function getApiBase(): string {
  return BASE_URL;
}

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
  if (!BASE_URL) throw new ApiError(0, 'Not connected to a server yet. Tap the server box on the sign-in screen.');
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
    if (controller.signal.aborted) throw new ApiError(0, `The SafeVoice server took too long to answer (${Math.round(timeoutMs / 1000)} s). Try again on a stronger signal.`);
    const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
    throw new ApiError(0, `Cannot reach the SafeVoice server at ${BASE_URL.replace(/^https?:\/\//, '')}${detail}. If you changed network, set the new address under Server.`);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Upload one file from the phone as form field "file". Uses the phone's own uploader, which reads the file
 * straight from disk and is steadier than fetch with FormData on Android, above all for audio and video.
 */
export async function uploadFile<T>(path: string, fileUri: string, mimeType: string): Promise<T> {
  if (!BASE_URL) throw new ApiError(0, 'Not connected to a server yet. Tap the server box on the sign-in screen.');
  const { uploadAsync, FileSystemUploadType } = await import('expo-file-system/legacy');
  let res: { status: number; body: string };
  try {
    res = await uploadAsync(apiUrl(path), fileUri, {
      httpMethod: 'POST',
      uploadType: FileSystemUploadType.MULTIPART,
      fieldName: 'file',
      mimeType,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    });
  } catch (err) {
    const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
    throw new ApiError(0, `Cannot reach the SafeVoice server at ${BASE_URL.replace(/^https?:\/\//, '')}${detail}`);
  }
  let body: { error?: string } = {};
  try {
    body = JSON.parse(res.body) as { error?: string };
  } catch {
    // not JSON: keep the status alone
  }
  if (res.status < 200 || res.status >= 300) throw new ApiError(res.status, body.error ?? `Upload failed (${res.status})`);
  return body as T;
}
