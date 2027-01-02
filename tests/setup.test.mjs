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

test("Google OAuth uses popup-free same-tab redirect to /auth/callback (immune to d.open errors)", () => {
  assert.equal(existsSync("src/lib/googleOAuth.ts"), true);
  assert.equal(existsSync("src/app/auth/callback/page.tsx"), true);
  const oauthHelper = readFileSync("src/lib/googleOAuth.ts", "utf8");
  const buttonSrc = readFileSync("src/components/auth/GoogleAuthButton.tsx", "utf8");
  assert.match(oauthHelper, /accounts\.google\.com\/o\/oauth2\/v2\/auth/);
  assert.match(buttonSrc, /window\.location\.assign/);
  assert.doesNotMatch(oauthHelper, /window\.open\s*\(/);
  assert.doesNotMatch(buttonSrc, /window\.open\s*\(/);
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
    "src/api/friends.api.ts",
    "src/api/events.api.ts",
    "src/lib/normalizedEntitySync.ts",
  ];
  for (const file of requiredStoreAndApiFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }
  assert.match(
    readFileSync("src/lib/normalizedEntitySync.ts", "utf8"),
    /createEntityAdapter/
  );
  assert.match(
    readFileSync("src/api/events.api.ts", "utf8"),
    /onCacheEntryAdded/
  );
});

test("all 6 App Router pages, AvatarPicker, Dockerfile, and Playwright E2E specs exist", () => {
  const requiredFiles = [
    "Dockerfile",
    "playwright.config.ts",
    "e2e/trips-home.spec.ts",
    "e2e/auth-and-onboarding.spec.ts",
    "e2e/profile-and-avatar.spec.ts",
    "src/app/page.tsx",
    "src/app/login/page.tsx",
    "src/app/signup/page.tsx",
    "src/app/auth/callback/page.tsx",
    "src/app/onboarding/page.tsx",
    "src/app/profile/page.tsx",
    "src/app/friends/page.tsx",
    "src/app/riders/[username]/page.tsx",
    "src/lib/riderDirectory.ts",
    "src/components/friends/FriendActionButton.tsx",
    "src/components/friends/InviteFriendsModal.tsx",
    "src/components/home/CompleteRideModal.tsx",
    "src/components/home/RiderProfileModal.tsx",
    "src/components/ui/ThemeToggle.tsx",
    "src/components/auth/GoogleAuthButton.tsx",
    "src/components/auth/AuthSplitShell.tsx",
    "src/components/profile/AvatarPicker.tsx",
    "src/components/profile/RiderProfileEditor.tsx",
    "src/components/home/HomeHero.tsx",
    "src/components/home/TripStatusTabs.tsx",
    "src/components/home/PreferenceFilterBar.tsx",
    "src/components/home/RideCard.tsx",
  ];
  for (const file of requiredFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }
});

test("domain TypeScript type files exist per feature area and use sequential numeric IDs", () => {
  const requiredTypeFiles = [
    "src/types/api.ts",
    "src/types/auth.ts",
    "src/types/health.ts",
    "src/types/preference.ts",
    "src/types/rider.ts",
    "src/types/ride.ts",
    "src/types/friend.ts",
    "src/types/event.ts",
  ];
  for (const file of requiredTypeFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }

  assert.match(readFileSync("src/types/rider.ts", "utf8"), /id:\s*number;/);
  assert.match(readFileSync("src/types/preference.ts", "utf8"), /id:\s*number;/);
  assert.match(readFileSync("src/types/ride.ts", "utf8"), /id:\s*number;/);
});
