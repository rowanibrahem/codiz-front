/**
 * API Client Foundation
 * ---------------------
 * Currently the dashboard runs on local mock data for frontend-first development.
 * When the separate Neon backend project is ready, set NEXT_PUBLIC_API_URL in .env.local
 * and route service functions through this client.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export interface ApiRequestOptions extends RequestInit {
  token?: string;
}

export async function apiFetch<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { token, headers, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Request failed");
    throw new Error(`API Error (${response.status}): ${errorText}`);
  }

  return response.json() as Promise<T>;
}
