const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export interface ApiError extends Error {
  status?: number;
}

async function toError(res: Response): Promise<ApiError> {
  let message = `Request failed with status ${res.status}`;
  try {
    const data = (await res.json()) as { error?: string };
    if (data?.error) message = data.error;
  } catch {
    // keep the default message when the body is not JSON
  }
  const error = new Error(message) as ApiError;
  error.status = res.status;
  return error;
}

async function request<T>(path: string, options: RequestInit): Promise<T> {
  let res: Response;
  try {
    // `options` is spread first so an explicit `headers` entry inside it cannot
    // clobber the merged header object built below.
    res = await fetch(`${API_URL}${path}`, {
      cache: 'no-store',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw new Error('Network error, please try again');
  }

  if (!res.ok) {
    throw await toError(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, { method: 'GET' });
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
}

export async function uploadFile<T>(path: string, file: File): Promise<T> {
  const formData = new FormData();
  formData.append('file', file);

  let res: Response;
  try {
    // Content-Type is deliberately omitted so the browser sets the multipart
    // boundary itself.
    res = await fetch(`${API_URL}${path}`, { method: 'POST', body: formData });
  } catch {
    // Previously an offline/DNS failure surfaced as a raw TypeError in the UI.
    throw new Error('Network error, please try again');
  }

  if (!res.ok) {
    throw await toError(res);
  }

  return (await res.json()) as T;
}
