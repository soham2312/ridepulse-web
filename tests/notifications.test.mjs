import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("trip notification types, Redux slice, SSE hook, RTK Query slice, and modular UI components exist", () => {
  const requiredFiles = [
    "src/types/notification.ts",
    "src/lib/sseParser.ts",
    "src/store/slices/notificationsSlice.ts",
    "src/api/notifications.api.ts",
    "src/hooks/useNotificationStream.ts",
    "src/components/notifications/NotificationBell.tsx",
    "src/components/notifications/NotificationDrawerModal.tsx",
    "src/components/notifications/NotificationCard.tsx",
    "src/components/home/TripChangeBanner.tsx",
    "src/components/home/EditRideModal.tsx",
  ];
  for (const file of requiredFiles) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }

  const storeSrc = readFileSync("src/store/store.ts", "utf8");
  assert.match(storeSrc, /notifications:\s*notificationsReducer/);

  const sliceSrc = readFileSync("src/store/slices/notificationsSlice.ts", "utf8");
  assert.match(sliceSrc, /clearAuthSession/);
  assert.match(sliceSrc, /openNotificationsDrawer/);
  assert.match(sliceSrc, /setSseConnected/);
});

test("SSE stream authenticates via Bearer header rather than exposing JWT in query URL", () => {
  const hookSrc = readFileSync("src/hooks/useNotificationStream.ts", "utf8");
  assert.match(hookSrc, /\/api\/notifications\/stream/);
  assert.match(hookSrc, /Authorization:\s*`Bearer \$\{token\}`/);
  assert.match(hookSrc, /text\/event-stream/);
  assert.doesNotMatch(hookSrc, /\?token=/);
});

test("NotificationCard and TripChangeBanner wire Agree, Request Callback, and tel: Call Host actions", () => {
  const cardSrc = readFileSync(
    "src/components/notifications/NotificationCard.tsx",
    "utf8"
  );
  const bannerSrc = readFileSync(
    "src/components/home/TripChangeBanner.tsx",
    "utf8"
  );

  assert.match(cardSrc, /AGREE/);
  assert.match(cardSrc, /REQUEST_CALLBACK/);
  assert.match(cardSrc, /tel:\$\{item\.hostPhone\}/);
  assert.match(cardSrc, /tel:\$\{item\.callbackPhone\}/);

  assert.match(bannerSrc, /Agree to Changes/);
  assert.match(bannerSrc, /Disagree \/ Request Callback/);
});
