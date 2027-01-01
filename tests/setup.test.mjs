import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";

test("env.example documents required public variables", () => {
  assert.equal(existsSync(".env.example"), true, ".env.example should exist");
  const envExample = readFileSync(".env.example", "utf8");
  assert.match(envExample, /NEXT_PUBLIC_API_URL=/);
  assert.match(envExample, /NEXT_PUBLIC_GOOGLE_CLIENT_ID=/);
  assert.doesNotMatch(envExample, /NEXT_PUBLIC_SUPABASE_/);
});

test("api client strips trailing slashes from backend URL", () => {
  const apiClient = readFileSync("src/lib/api.ts", "utf8");
  assert.match(apiClient, /\.replace\(\/\\\/\+\$\/,\s*""\)/);
  assert.match(apiClient, /\/api\/health/);
  assert.match(apiClient, /\/api\/auth\/google/);
  assert.match(apiClient, /\/api\/preferences/);
});
