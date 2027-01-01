export interface ApiErrorPayload {
  error?: string;
  message?: string;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  token?: string | null;
}
