import { ENV } from "@/config/env";
import type { ApiErrorPayload, ApiRequestOptions } from "@/types/api";

/**
 * Typed HTTP error thrown by `apiRequest` so callers can inspect HTTP status codes
 * (e.g., 401 Unauthorized vs 409 Conflict) cleanly.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = "api_error") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<TResponse>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<TResponse> {
  const { body, token, headers: customHeaders, ...restInit } = options;

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers(customHeaders);

  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${ENV.API_BASE_URL}${normalizedPath}`, {
      ...restInit,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch (networkErr) {
    const detail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(`Unable to reach backend (${detail})`, 0, "network_error");
  }

  if (!response.ok) {
    let message = `Request failed with HTTP ${response.status}`;
    let code = "http_error";

    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload.message) {
        message = payload.message;
      }
      if (payload.error) {
        code = payload.error;
      }
    } catch {
      // Response body was empty or non-JSON; keep fallback status message
    }

    throw new ApiError(message, response.status, code);
  }

  return (await response.json()) as TResponse;
}
