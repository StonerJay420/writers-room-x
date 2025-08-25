export const API_BASE = process.env.API_BASE || 'http://localhost:8080';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });
  let body: any = null;
  try {
    // Attempt to parse JSON for both success and error responses.  Many
    // endpoints return structured errors with request_id.  If
    // parsing fails, body will remain null.
    body = await res.clone().json();
  } catch (_) {
    // ignore JSON parsing errors
  }
  if (!res.ok) {
    const error: any = new Error(
      (body && body.error) || `API request failed with status ${res.status}`,
    );
    if (body && body.request_id) {
      error.requestId = body.request_id;
    }
    throw error;
  }
  // If body is still null because parsing failed, fall back to res.json()
  if (body === null) {
    return (await res.json()) as T;
  }
  return body as T;
}