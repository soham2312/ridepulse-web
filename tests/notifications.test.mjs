import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("trip notification types, SSE stream hook, RTK Query slice, and UI modals exist", () => {
  const requiredFiles = [
    "src/types/notification.ts",
    "src/lib/sseParser.ts",
    "src/api/notifications.api.ts",
    "src/hooks/useNotificationStream.ts",
    "src/components/notifications/NotificationBell.tsx",
    "src/components/home/EditRideModal.tsx",
  ];
  for (const file of requiredFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }
});

test("SSE stream authenticates via Bearer header rather than exposing JWT in query URL", () => {
  const hookSrc = readFileSync("src/hooks/useNotificationStream.ts", "utf8");
  assert.match(hookSrc, /\/api\/notifications\/stream/);
  assert.match(hookSrc, /Authorization:\s*`Bearer \$\{token\}`/);
  assert.match(hookSrc, /text\/event-stream/);
  assert.doesNotMatch(hookSrc, /\?token=/);
});

test("NotificationBell and TripDetailModal wire Agree, Request Callback, and tel: Call Host actions", () => {
  const bellSrc = readFileSync(
    "src/components/notifications/NotificationBell.tsx",
    "utf8"
  );
  const modalSrc = readFileSync(
    "src/components/home/TripDetailModal.tsx",
    "utf8"
  );

  assert.match(bellSrc, /AGREE/);
  assert.match(bellSrc, /REQUEST_CALLBACK/);
  assert.match(bellSrc, /tel:\$\{item\.hostPhone\}/);
  assert.match(bellSrc, /tel:\$\{item\.callbackPhone\}/);

  assert.match(modalSrc, /EditRideModal/);
  assert.match(modalSrc, /Agree to Changes/);
  assert.match(modalSrc, /Disagree \/ Request Callback/);
});
