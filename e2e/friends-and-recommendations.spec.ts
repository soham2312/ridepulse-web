import { expect, test } from "@playwright/test";
import { installMockRidePulseApi } from "./fixtures/mockApi";

test.describe("Friends List, Inline Request Notifications & Friend Trip Recommendations", () => {
  test("discovers riders on /friends, accepts friend request from notification bell, filters Friends' Trips, and invites friends", async ({
    page,
  }) => {
    await installMockRidePulseApi(page);

    // Mock Friends & Notification endpoints cleanly on top of base mock API
    const friendsState: {
      friends: Array<{
        riderId: number;
        username: string;
        displayName: string;
        avatarUrl: string | null;
        bikeModel: string;
        sharedRidesCount: number;
        friendsSince: string;
      }>;
      incomingRequests: Array<{
        friendshipId: number;
        riderId: number;
        username: string;
        displayName: string;
        avatarUrl: string | null;
        bikeModel: string;
        direction: "INCOMING";
        createdAt: string;
      }>;
      outgoingRequests: Array<{
        friendshipId: number;
        riderId: number;
        username: string;
        displayName: string;
        avatarUrl: string | null;
        bikeModel: string;
        direction: "OUTGOING";
        createdAt: string;
      }>;
      suggestions: Array<{
        riderId: number;
        username: string;
        displayName: string;
        avatarUrl: string | null;
        bikeModel: string;
        sharedRidesCount: number;
        dnaOverlapCount: number;
      }>;
      invitedRideIds: number[];
    } = {
      friends: [],
      incomingRequests: [
        {
          friendshipId: 91,
          riderId: 2,
          username: "t2w_archive",
          displayName: "Tales on 2 Wheels Archive",
          avatarUrl: null,
          bikeModel: "Himalayan 450",
          direction: "INCOMING",
          createdAt: "2027-01-02T09:00:00Z",
        },
      ],
      outgoingRequests: [],
      suggestions: [
        {
          riderId: 44,
          username: "vikram_ghats",
          displayName: "Vikram Rao",
          avatarUrl: null,
          bikeModel: "Interceptor 650",
          sharedRidesCount: 2,
          dnaOverlapCount: 4,
        },
      ],
      invitedRideIds: [],
    };

    await page.route("**/api/friends", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          friends: friendsState.friends,
          incomingRequests: friendsState.incomingRequests,
          outgoingRequests: friendsState.outgoingRequests,
        }),
      });
    });

    await page.route("**/api/friends/**", async (route) => {
      const url = route.request().url();
      const method = route.request().method();
      if (url.includes("/api/friends/suggestions") && method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(friendsState.suggestions),
        });
        return;
      }

      const statusMatch = url.match(/\/api\/friends\/status\/(\d+)$/);
      if (statusMatch && method === "GET") {
        const targetId = Number(statusMatch[1]);
        const isFriend = friendsState.friends.some(
          (f) => f.riderId === targetId
        );
        const isIncoming = friendsState.incomingRequests.some(
          (r) => r.riderId === targetId
        );
        const isOutgoing = friendsState.outgoingRequests.some(
          (r) => r.riderId === targetId
        );
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            targetRiderId: targetId,
            status: isFriend
              ? "FRIENDS"
              : isIncoming
              ? "PENDING_RECEIVED"
              : isOutgoing
              ? "PENDING_SENT"
              : "NONE",
          }),
        });
        return;
      }

      if (url.endsWith("/accept") && method === "POST") {
        const parts = url.split("/");
        const targetId = Number(parts[parts.length - 2]);
        const req = friendsState.incomingRequests.find(
          (r) => r.riderId === targetId
        );
        friendsState.incomingRequests = friendsState.incomingRequests.filter(
          (r) => r.riderId !== targetId
        );
        if (req) {
          friendsState.friends.push({
            riderId: req.riderId,
            username: req.username,
            displayName: req.displayName,
            avatarUrl: req.avatarUrl,
            bikeModel: req.bikeModel,
            sharedRidesCount: 3,
            friendsSince: "2027-01-02T10:00:00Z",
          });
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ targetRiderId: targetId, status: "FRIENDS" }),
        });
        return;
      }

      if (method === "POST" && /\/api\/friends\/\d+$/.test(url)) {
        const targetId = Number(url.split("/").pop());
        const sug = friendsState.suggestions.find(
          (s) => s.riderId === targetId
        );
        friendsState.suggestions = friendsState.suggestions.filter(
          (s) => s.riderId !== targetId
        );
        if (sug) {
          friendsState.outgoingRequests.push({
            friendshipId: 99,
            riderId: sug.riderId,
            username: sug.username,
            displayName: sug.displayName,
            avatarUrl: sug.avatarUrl,
            bikeModel: sug.bikeModel,
            direction: "OUTGOING",
            createdAt: "2027-01-02T10:05:00Z",
          });
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            targetRiderId: targetId,
            status: "PENDING_SENT",
          }),
        });
        return;
      }

      await route.fallback();
    });

    await page.route("**/api/notifications", async (route) => {
      const hasIncoming = friendsState.incomingRequests.length > 0;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          unreadCount: hasIncoming ? 1 : 0,
          pendingActionCount: 0,
          notifications: [
            {
              id: 701,
              recipientRiderId: 21,
              rideId: null,
              rideTitle: null,
              changeEventId: null,
              type: "FRIEND_REQUEST_RECEIVED",
              actorRiderId: 2,
              actorUsername: "t2w_archive",
              actorDisplayName: "Tales on 2 Wheels Archive",
              title: "Friend request from @t2w_archive",
              message:
                "@t2w_archive (Tales on 2 Wheels Archive) wants to connect and share pack trips with you.",
              hostNote: null,
              hostPhone: null,
              changes: [],
              agreementStatus: "NONE",
              callbackPhone: null,
              callbackNote: null,
              isRead: !hasIncoming,
              createdAt: "2027-01-02T09:00:00Z",
              respondedAt: null,
            },
          ],
        }),
      });
    });

    await page.route("**/api/rides/*/invite", async (route) => {
      const parts = route.request().url().split("/");
      const rideId = Number(parts[parts.length - 2]);
      friendsState.invitedRideIds.push(rideId);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ rideId, invitedCount: 1 }),
      });
    });

    // Override /api/rides so once @t2w_archive is accepted as a friend, their hosted rides carry hostedByFriend=true
    await page.route("**/api/rides?*", async (route) => {
      const isT2wFriend = friendsState.friends.some((f) => f.riderId === 2);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            id: 3,
            creatorId: 2,
            hostUsername: "t2w_archive",
            hostAvatarUrl: null,
            title: "#039 Ride to Coast — Palolem & Goa",
            description: "Multi-day Konkan coastal run.",
            routeSummary: "Bangalore -> Honnavar -> Palolem Beach",
            rideStyle: "touring",
            distanceKm: 1100,
            maxRiders: 12,
            participantCount: 1,
            stopCount: 3,
            joinedByMe: false,
            status: "planned",
            startTime: "2027-03-15T00:30:00Z",
            tags: ["coastal", "multi_day"],
            hostedByFriend: isT2wFriend,
            joinedFriendCount: isT2wFriend ? 1 : 0,
            joinedFriendUsernames: isT2wFriend ? ["vikram_ghats"] : [],
          },
          {
            id: 99,
            creatorId: 88,
            hostUsername: "solo_explorer",
            hostAvatarUrl: null,
            title: "Solo Highway Sprint",
            description: "Quick morning sprint.",
            routeSummary: "Bangalore -> Krishnagiri",
            rideStyle: "spirited",
            distanceKm: 180,
            maxRiders: 8,
            participantCount: 1,
            stopCount: 1,
            joinedByMe: false,
            status: "planned",
            startTime: "2027-03-20T00:30:00Z",
            tags: ["highway"],
            hostedByFriend: false,
            joinedFriendCount: 0,
            joinedFriendUsernames: [],
          },
          {
            id: 77,
            creatorId: 1,
            hostUsername: "soham_rides",
            hostAvatarUrl: null,
            title: "Soham's Hosted Kudremukha Run",
            description: "Ridge loop.",
            routeSummary: "Bangalore -> Kalasa -> Kudremukha",
            rideStyle: "touring",
            distanceKm: 640,
            maxRiders: 10,
            participantCount: 2,
            stopCount: 1,
            joinedByMe: true,
            status: "active",
            startTime: "2027-01-02T00:30:00Z",
            tags: ["ghats"],
            hostedByFriend: false,
            joinedFriendCount: 0,
            joinedFriendUsernames: [],
          },
        ]),
      });
    });

    // 1. Log in as existing rider @soham_rides
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/);

    // 2. Accept incoming friend request directly inside the Notification Bell
    await page.getByRole("button", { name: "Trip notifications" }).click();
    await expect(
      page.getByText("Friend request from @t2w_archive")
    ).toBeVisible();
    await page.getByRole("button", { name: "Accept Request" }).click();
    await expect(page.getByText("Friends Connected")).toBeVisible();
    await page.getByRole("button", { name: "Close notifications" }).click();

    // 3. Verify RideCard now displays Friend Host & friend going badges, and Friends' Trips filter narrows feed
    await expect(page.getByText("Friend Host")).toBeVisible();
    await expect(page.getByText("@vikram_ghats going")).toBeVisible();

    await page.getByRole("button", { name: "Friends' Trips" }).click();
    await expect(
      page.getByText("#039 Ride to Coast — Palolem & Goa")
    ).toBeVisible();
    await expect(page.getByText("Solo Highway Sprint")).toHaveCount(0);

    // Toggle off Friends' Trips and invite @t2w_archive to Solo Highway Sprint via TripDetailModal
    await page.getByRole("button", { name: "Friends' Trips" }).click();
    await page.route("**/api/rides/99", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ride: {
            id: 99,
            creatorId: 88,
            hostUsername: "solo_explorer",
            hostAvatarUrl: null,
            title: "Solo Highway Sprint",
            description: "Quick morning sprint.",
            routeSummary: "Bangalore -> Krishnagiri",
            rideStyle: "spirited",
            distanceKm: 180,
            maxRiders: 8,
            participantCount: 1,
            stopCount: 0,
            joinedByMe: false,
            status: "planned",
            startTime: "2027-03-20T00:30:00Z",
            tags: ["highway"],
          },
          participants: [
            {
              riderId: 88,
              username: "solo_explorer",
              displayName: "Solo Explorer",
              avatarUrl: null,
              bikeModel: "Duke 390",
              role: "host",
              joinedAt: "2027-01-02T08:00:00Z",
            },
          ],
          stops: [],
          hostPhone: null,
          latestChange: null,
        }),
      });
    });
    await page.getByText("Solo Highway Sprint").click();
    await page.getByRole("button", { name: /Invite Friends/i }).click();
    await page
      .getByRole("dialog", { name: "Invite friends to trip" })
      .getByText("@t2w_archive")
      .click();
    await page.getByRole("button", { name: /Send Invite \(1\)/i }).click();
    await expect(
      page.getByText("Sent trip invite to 1 friend!")
    ).toBeVisible();
    expect(friendsState.invitedRideIds).toContain(99);
    await page.getByRole("button", { name: "Close trip details" }).click();

    // 4b. Host completes their own hosted ride via CompleteRideModal
    let completedPayload: { actualDistanceKm?: number; completionNote?: string } | null = null;
    await page.route("**/api/rides/77", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ride: {
            id: 77,
            creatorId: 1,
            hostUsername: "soham_rides",
            hostAvatarUrl: null,
            title: "Soham's Hosted Kudremukha Run",
            description: "Ridge loop.",
            routeSummary: "Bangalore -> Kalasa -> Kudremukha",
            rideStyle: "touring",
            distanceKm: 640,
            maxRiders: 10,
            participantCount: 2,
            stopCount: 1,
            joinedByMe: true,
            status: completedPayload ? "completed" : "active",
            startTime: "2027-01-02T00:30:00Z",
            tags: ["ghats"],
          },
          participants: [
            {
              riderId: 1,
              username: "soham_rides",
              displayName: "Soham",
              avatarUrl: null,
              bikeModel: "Shotgun 650",
              role: "host",
              joinedAt: "2027-01-01T08:00:00Z",
            },
          ],
          stops: [],
          hostPhone: null,
          latestChange: null,
        }),
      });
    });
    await page.route("**/api/rides/77/complete", async (route) => {
      completedPayload = route.request().postDataJSON() as {
        actualDistanceKm?: number;
        completionNote?: string;
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ride: {
            id: 77,
            creatorId: 1,
            hostUsername: "soham_rides",
            hostAvatarUrl: null,
            title: "Soham's Hosted Kudremukha Run",
            description: "Ridge loop.",
            routeSummary: "Bangalore -> Kalasa -> Kudremukha",
            rideStyle: "touring",
            distanceKm: completedPayload.actualDistanceKm ?? 640,
            maxRiders: 10,
            participantCount: 2,
            stopCount: 1,
            joinedByMe: true,
            status: "completed",
            startTime: "2027-01-02T00:30:00Z",
            tags: ["ghats"],
          },
          participants: [],
          stops: [],
          hostPhone: null,
          latestChange: null,
        }),
      });
    });

    // 4. Open /friends, verify @t2w_archive is in My Friends, and send request to suggested @vikram_ghats
    await page.getByText("Soham's Hosted Kudremukha Run").click();
    await page.getByRole("button", { name: "Complete Ride" }).click();
    await page
      .getByRole("dialog", { name: "Complete trip" })
      .getByLabel("Final Distance Logged (km)")
      .fill("655");
    await page
      .getByRole("dialog", { name: "Complete trip" })
      .getByLabel("Wrap-Up Note for Pack (Optional)")
      .fill("Everyone home safe!");
    await page.getByRole("button", { name: "Confirm & Complete Ride" }).click();
    await expect(
      page.getByText("Trip Completed — logged to pack history")
    ).toBeVisible();
    await page.getByRole("button", { name: "Close trip details" }).click();

    await page.goto("/friends");
    await expect(
      page.getByRole("heading", { name: "Riding Crew & Friends" })
    ).toBeVisible();
    await expect(page.getByText("@t2w_archive")).toBeVisible();

    await page.getByRole("button", { name: "Discover Riders" }).click();
    await expect(page.getByText("@vikram_ghats")).toBeVisible();
    await page.getByRole("button", { name: "Add Friend" }).click();
    await expect(
      page.getByText("Friend request sent to @vikram_ghats.")
    ).toBeVisible();
  });

  test("streams live server-pushed SSE domain_event updates into normalized RTK Query cache without refresh", async ({
    page,
  }) => {
    await installMockRidePulseApi(page);

    // Override /api/events/stream to emit a server-pushed `ride.created` domain_event from another rider
    await page.route("**/api/events/stream", async (route) => {
      const domainEvent = {
        eventId: "evt-live-ride-501",
        eventType: "ride.created",
        entityId: 501,
        actorRiderId: 88,
        targetRiderId: null,
        ride: {
          id: 501,
          creatorId: 88,
          hostUsername: "live_remote_host",
          hostAvatarUrl: null,
          title: "Live Server-Pushed Wayanad Monsoon Run",
          description: "Streamed via SSE onCacheEntryAdded into createEntityAdapter.",
          routeSummary: "Bangalore -> Mysore -> Wayanad",
          rideStyle: "touring",
          distanceKm: 580,
          maxRiders: 14,
          participantCount: 1,
          stopCount: 2,
          joinedByMe: false,
          status: "planned",
          startTime: "2027-07-10T00:30:00Z",
          tags: ["ghats"],
        },
        rider: null,
        occurredAt: "2027-01-02T13:00:00Z",
      };

      const sseBody =
        `event: connected\ndata: {"authenticated":false,"riderId":0}\n\n` +
        `id: ${domainEvent.eventId}\nevent: domain_event\ndata: ${JSON.stringify(
          domainEvent
        )}\n\n`;

      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: sseBody,
      });
    });

    // Visit Home even as an unauthenticated guest — the live SSE domain event appears in 0ms without refresh!
    await page.goto("/");
    await expect(
      page.getByText("Live Server-Pushed Wayanad Monsoon Run")
    ).toBeVisible();
  });
});
