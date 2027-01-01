import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("env.example documents only backend & Google public variables (no direct DB keys)", () => {
  assert.equal(existsSync(".env.example"), true, ".env.example should exist");
  const envExample = readFileSync(".env.example", "utf8");
  assert.match(envExample, /NEXT_PUBLIC_API_URL=/);
  assert.match(envExample, /NEXT_PUBLIC_GOOGLE_CLIENT_ID=/);
  assert.doesNotMatch(envExample, /NEXT_PUBLIC_SUPABASE_/);
});

test("config/env.ts normalizes URLs and sanitizes Google Client ID", () => {
  const envConfig = readFileSync("src/config/env.ts", "utf8");
  assert.match(envConfig, /normalizeBaseUrl/);
  assert.match(envConfig, /sanitizeGoogleClientId/);
  assert.match(envConfig, /\.apps\.googleusercontent\.com/);
});

test("next.config.ts sets popup-safe Cross-Origin-Opener-Policy header for Google OAuth", () => {
  const nextConfig = readFileSync("next.config.ts", "utf8");
  assert.match(nextConfig, /Cross-Origin-Opener-Policy/);
  assert.match(nextConfig, /same-origin-allow-popups/);
});

test("RTK Query store and domain API slices exist", () => {
  const requiredStoreAndApiFiles = [
    "src/store/store.ts",
    "src/store/hooks.ts",
    "src/store/StoreProvider.tsx",
    "src/store/slices/authSlice.ts",
    "src/api/client.ts",
    "src/api/health.api.ts",
    "src/api/auth.api.ts",
    "src/api/riders.api.ts",
    "src/api/preferences.api.ts",
    "src/api/rides.api.ts",
  ];
  for (const file of requiredStoreAndApiFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }
});

test("all 5 App Router pages and AvatarPicker exist", () => {
  const requiredPagesAndComponents = [
    "src/app/page.tsx",
    "src/app/login/page.tsx",
    "src/app/signup/page.tsx",
    "src/app/onboarding/page.tsx",
    "src/app/profile/page.tsx",
    "src/components/auth/GoogleAuthButton.tsx",
    "src/components/auth/AuthSplitShell.tsx",
    "src/components/profile/AvatarPicker.tsx",
    "src/components/home/HomeHero.tsx",
    "src/components/home/TripStatusTabs.tsx",
    "src/components/home/PreferenceFilterBar.tsx",
    "src/components/home/RideCard.tsx",
  ];
  for (const file of requiredPagesAndComponents) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }
});

test("domain TypeScript type files exist per feature area and use sequential numeric IDs", () => {
  const requiredTypeFiles = [
    "src/types/api.ts",
    "src/types/auth.ts",
    "src/types/google-gsi.d.ts",
    "src/types/health.ts",
    "src/types/preference.ts",
    "src/types/rider.ts",
    "src/types/ride.ts",
  ];
  for (const file of requiredTypeFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }

  assert.match(readFileSync("src/types/rider.ts", "utf8"), /id:\s*number;/);
  assert.match(readFileSync("src/types/preference.ts", "utf8"), /id:\s*number;/);
  assert.match(readFileSync("src/types/ride.ts", "utf8"), /id:\s*number;/);
});
