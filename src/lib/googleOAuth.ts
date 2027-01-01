import { ENV, STORAGE_KEYS } from "@/config/env";

export type AuthIntentMode = "login" | "signup";

interface StoredOAuthState {
  nonce: string;
  mode: AuthIntentMode;
  createdAt: number;
}

export type ParsedOAuthCallback =
  | {
      ok: true;
      accessToken: string;
      mode: AuthIntentMode;
    }
  | {
      ok: false;
      errorCode: string;
      message: string;
      expectedRedirectUri: string;
    };

const STATE_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutes

export function getGoogleCallbackRedirectUri(): string {
  if (typeof window === "undefined") {
    return "/auth/callback";
  }
  return `${window.location.origin}/auth/callback`;
}

/**
 * Builds a standard Google OAuth 2.0 same-tab redirect URL.
 * Navigates via `window.location.assign(...)` (zero popup windows) so browser
 * popup-blockers and extensions can never break sign-in.
 */
export function buildGoogleOAuthRedirectUrl(mode: AuthIntentMode): string {
  const nonce =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const stateRecord: StoredOAuthState = {
    nonce,
    mode,
    createdAt: Date.now(),
  };

  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.GOOGLE_OAUTH_STATE,
      JSON.stringify(stateRecord)
    );
  } catch {
    // Continue even in strict storage modes; callback falls back gracefully
  }

  const redirectUri = getGoogleCallbackRedirectUri();
  const params = new URLSearchParams({
    client_id: ENV.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "token",
    scope: "openid profile",
    include_granted_scopes: "true",
    prompt: "select_account",
    state: `${mode}:${nonce}`,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export function consumeGoogleOAuthCallback(
  hashString: string,
  searchString: string
): ParsedOAuthCallback {
  const expectedRedirectUri = getGoogleCallbackRedirectUri();
  const hashParams = new URLSearchParams(hashString.replace(/^#/, ""));
  const queryParams = new URLSearchParams(searchString.replace(/^\?/, ""));

  const oauthError = hashParams.get("error") || queryParams.get("error");
  if (oauthError) {
    const desc =
      hashParams.get("error_description") ||
      queryParams.get("error_description") ||
      oauthError;
    return {
      ok: false,
      errorCode: oauthError,
      message:
        oauthError === "access_denied"
          ? "Google sign-in was cancelled."
          : `Google returned an error: ${desc}`,
      expectedRedirectUri,
    };
  }

  const accessToken = hashParams.get("access_token");
  const returnedState = hashParams.get("state") || "";

  if (!accessToken) {
    return {
      ok: false,
      errorCode: "missing_token",
      message: "No Google access token was found in the callback URL.",
      expectedRedirectUri,
    };
  }

  const [stateModePrefix, stateNonce] = returnedState.includes(":")
    ? (returnedState.split(":", 2) as [string, string])
    : ["login", returnedState];

  const fallbackMode: AuthIntentMode =
    stateModePrefix === "signup" ? "signup" : "login";

  try {
    const rawStored = window.sessionStorage.getItem(
      STORAGE_KEYS.GOOGLE_OAUTH_STATE
    );
    window.sessionStorage.removeItem(STORAGE_KEYS.GOOGLE_OAUTH_STATE);

    if (rawStored) {
      const parsed = JSON.parse(rawStored) as StoredOAuthState;
      const isExpired = Date.now() - parsed.createdAt > STATE_MAX_AGE_MS;
      if (isExpired || !stateNonce || parsed.nonce !== stateNonce) {
        return {
          ok: false,
          errorCode: "invalid_state",
          message:
            "Your login state expired or did not match. Please start Google sign-in again.",
          expectedRedirectUri,
        };
      }
      return {
        ok: true,
        accessToken,
        mode: parsed.mode,
      };
    }
  } catch {
    // Fall back to prefix when sessionStorage is unavailable
  }

  return {
    ok: true,
    accessToken,
    mode: fallbackMode,
  };
}
