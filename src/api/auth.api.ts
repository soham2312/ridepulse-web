import { apiRequest } from "@/api/client";
import type { AuthResponse, GoogleAuthRequest } from "@/types/auth";

export function authenticateWithGoogle(
  payload: GoogleAuthRequest
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/google", {
    method: "POST",
    body: payload,
  });
}
