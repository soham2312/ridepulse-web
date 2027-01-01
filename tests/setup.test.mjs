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

test("config/env.ts normalizes trailing slashes on NEXT_PUBLIC_API_URL", () => {
  const envConfig = readFileSync("src/config/env.ts", "utf8");
  assert.match(envConfig, /normalizeBaseUrl/);
  assert.match(envConfig, /\.replace\(\/\\\/\+\$\/,\s*""\)/);
});

test("domain API folder breakdown exists with typed client", () => {
  const requiredApiFiles = [
    "src/api/client.ts",
    "src/api/health.api.ts",
    "src/api/auth.api.ts",
    "src/api/riders.api.ts",
    "src/api/preferences.api.ts",
    "src/api/rides.api.ts",
  ];
  for (const file of requiredApiFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }

  assert.equal(
    existsSync("src/lib/api.ts"),
    false,
    "legacy monolithic src/lib/api.ts should be removed"
  );
});

test("domain TypeScript type files exist per feature area", () => {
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
});

test("modular hooks and UI components exist", () => {
  const requiredFiles = [
    "src/hooks/useBackendHealth.ts",
    "src/hooks/useRideCatalog.ts",
    "src/hooks/useRiderSession.ts",
    "src/components/layout/AppHeader.tsx",
    "src/components/ui/AlertBanner.tsx",
    "src/components/auth/GoogleSignInCard.tsx",
    "src/components/rider/RiderProfileCard.tsx",
    "src/components/preferences/PreferenceCatalogSection.tsx",
    "src/components/rides/CompletedRidesSection.tsx",
  ];
  for (const file of requiredFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }
});
