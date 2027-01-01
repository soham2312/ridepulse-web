import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";

test("env.example documents required public variables", () => {
  assert.equal(existsSync(".env.example"), true, ".env.example should exist");
  const envExample = readFileSync(".env.example", "utf8");
  assert.match(envExample, /NEXT_PUBLIC_API_URL=/);
  assert.match(envExample, /NEXT_PUBLIC_SUPABASE_URL=/);
  assert.match(envExample, /NEXT_PUBLIC_SUPABASE_ANON_KEY=/);
});

test("home page checks backend /api/health endpoint", () => {
  const page = readFileSync("src/app/page.tsx", "utf8");
  assert.match(page, /\/api\/health/);
  assert.match(page, /NEXT_PUBLIC_API_URL/);
});
