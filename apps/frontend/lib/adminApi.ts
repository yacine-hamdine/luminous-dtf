import { clearToken, getToken } from "@/lib/adminAuth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export interface ApiError extends Error {
  status?: number;
}

function unauthorizedRedirect(): void {
  if (typeof window === "undefined") return;
  clearToken();
  // Full reload so all client-side state (stores, caches) is dropped on session expiry
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/admin/login");
}

async function request<T>(path: string, options: RequestInit): Promise<T> {
  const token = getToken();

  let res: Response;
  try {
    // `options` is spread before `headers` so a caller-supplied `headers` entry
    // cannot silently drop the Authorization header built here.
    res = await fetch(`${API_URL}${path}`, {
      cache: "no-store",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new Error("Network error, please try again");
  }

  if (res.status === 401) {
    unauthorizedRedirect();
    throw new Error("Session expired, please sign in again");
  }

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // keep the default message when the body is not JSON
    }
    const error = new Error(message) as ApiError;
    error.status = res.status;
    throw error;
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: "POST", body: JSON.stringify(body) });
}

export function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: "PATCH", body: JSON.stringify(body) });
}

export function apiDelete<T = void>(path: string): Promise<T> {
  return request<T>(path, { method: "DELETE" });
}
