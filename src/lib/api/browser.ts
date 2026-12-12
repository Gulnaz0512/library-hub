export type PageResult<T> = { data: T[]; meta: { page: number; pageSize: number; total: number; totalPages: number } };
export type Resource<T> = { data: T };

export class RequestError extends Error {
  constructor(message: string, public status: number, public fieldErrors: Record<string, string[]> = {}) { super(message); }
}

export async function api<T>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/v1' + path, {
    method, signal, cache: 'no-store',
    ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
  });
  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new RequestError(json?.error?.message ?? 'The request could not be completed.', response.status, json?.error?.fieldErrors);
  }
  return response.json();
}

export function params(filters: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== '' && value !== undefined) search.set(key, String(value));
  return '?' + search.toString();
}
