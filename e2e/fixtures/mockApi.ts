import type { Page } from "@playwright/test";

export interface MockRiderRecord {
  id: number;
  googleSub: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  onboardingCompleted: boolean;
  createdAt: string;
  optionIds: number[];
}

export interface MockOption {
  id: number;
  code: string;
  name: string;
  description: string;
  source: "system" | "user";
  sortOrder: number;
}

export interface MockCategory {
  id: number;
  code: string;
  name: string;
  description: string;
  sortOrder: number;
  options: MockOption[];
}

interface MockStop {
  id: number;
  name: string;
  stopType: string;
  lat: number;
  lng: number;
  orderIndex: number;
  plannedArrival: string | null;
}

interface MockRideRecord {
  id: number;
  creatorId: number;
  title: string;
  description: string | null;
  routeSummary: string | null;
  rideStyle: string;
  distanceKm: number | null;
  maxRiders: number | null;
  status: string;
  startTime: string;
  tags: string[];
  participantIds: number[];
  stops: MockStop[];
  hostPhone?: string | null;
}

interface MockNotificationRecord {
  id: number;
  recipientRiderId: number;
  rideId: number;
  rideTitle: string;
  changeEventId: number | null;
  type: "TRIP_UPDATED" | "TRIP_CANCELLED" | "CALLBACK_REQUESTED";
  actorRiderId: number;
  actorUsername: string;
  actorDisplayName: string | null;
  title: string;
  message: string;
  hostNote: string | null;
  hostPhone: string | null;
  changes: Array<{
    field: string;
    label: string;
    oldValue: string | null;
    newValue: string | null;
  }>;
  agreementStatus: "NONE" | "PENDING" | "AGREED" | "CALLBACK_REQUESTED";
  callbackPhone: string | null;
  callbackNote: string | null;
  isRead: boolean;
  createdAt: string;
  respondedAt: string | null;
}

export async function installMockRidePulseApi(page: Page) {
  let nextRiderId = 2;
  let nextOptionId = 200;
  let nextRideId = 10;
  let nextStopId = 500;
  let nextNotificationId = 900;
  let nextChangeEventId = 50;

  const notifications: MockNotificationRecord[] = [];

  const categories: MockCategory[] = [
    {
      id: 1,
      code: "terrain",
      name: "Terrain & Road Type",
      description: "What kind of roads you enjoy riding",
      sortOrder: 1,
      options: [
        {
          id: 101,
          code: "ghats",
          name: "Ghats & Hairpins",
          description: "Twisty mountain switchbacks",
          source: "system",
          sortOrder: 1,
        },
        {
          id: 102,
          code: "coastal",
          name: "Coastal & Beach Routes",
          description: "Seaside highways and beaches",
          source: "system",
          sortOrder: 2,
        },
        {
          id: 103,
          code: "coffee_estates",
          name: "Coffee & Tea Estates",
          description: "Misty estate bends",
          source: "system",
          sortOrder: 3,
        },
      ],
    },
    {
      id: 2,
      code: "distance",
      name: "Ride Distance",
      description: "Preferred total ride distance",
      sortOrder: 2,
      options: [
        {
          id: 104,
          code: "medium_300_700",
          name: "300 - 700 km",
          description: "Classic weekend hill runs",
          source: "system",
          sortOrder: 1,
        },
        {
          id: 105,
          code: "long_700_1200",
          name: "700 - 1,200 km",
          description: "Extended multi-day loops",
          source: "system",
          sortOrder: 2,
        },
      ],
    },
  ];

  const riders: MockRiderRecord[] = [
    {
      id: 1,
      googleSub: "sub-existing-soham",
      username: "soham_rides",
      displayName: "Soham",
      avatarUrl: "https://example.com/soham-google.png",
      bikeModel: "Royal Enfield Himalayan 450",
      onboardingCompleted: true,
      createdAt: "2026-11-01T00:00:00Z",
      optionIds: [101, 104],
    },
    {
      id: 99,
      googleSub: "system:t2w_archive",
      username: "t2w_archive",
      displayName: "T2W Archive",
      avatarUrl: null,
      bikeModel: "Community Archive",
      onboardingCompleted: true,
      createdAt: "2026-01-01T00:00:00Z",
      optionIds: [101],
    },
  ];

  const rides: MockRideRecord[] = [
    {
      id: 1,
      creatorId: 99,
      title: "#038 Heritage Trail — Ajanta & Ellora",
      description: "8-day Deccan plateau heritage expedition.",
      routeSummary: "Bangalore -> Bijapur -> Aurangabad",
      rideStyle: "touring",
      distanceKm: 2500,
      maxRiders: 20,
      status: "active",
      startTime: "2026-12-28T00:30:00Z",
      tags: ["highway", "multi_day"],
      participantIds: [99],
      stops: [
        {
          id: 1,
          name: "Hebbal Flyover Meetup",
          stopType: "meetup",
          lat: 13.03,
          lng: 77.59,
          orderIndex: 1,
          plannedArrival: "2026-12-28T00:30:00Z",
        },
      ],
    },
    {
      id: 2,
      creatorId: 99,
      title: "#039 Ride to Coast — Palolem & Goa",
      description: "Annual multi-day coastal run hitting Konkan sea highways.",
      routeSummary: "Bangalore -> Honnavar -> Palolem Beach",
      rideStyle: "touring",
      distanceKm: 1100,
      maxRiders: 15,
      status: "planned",
      startTime: "2027-01-23T00:00:00Z",
      tags: ["coastal", "long_700_1200"],
      participantIds: [99],
      stops: [
        {
          id: 2,
          name: "NICE Road Tumkur Meetup",
          stopType: "meetup",
          lat: 13.04,
          lng: 77.49,
          orderIndex: 1,
          plannedArrival: "2027-01-23T00:00:00Z",
        },
        {
          id: 3,
          name: "Palolem Beach Camp",
          stopType: "destination",
          lat: 15.01,
          lng: 74.02,
          orderIndex: 2,
          plannedArrival: "2027-01-23T11:30:00Z",
        },
      ],
    },
    {
      id: 3,
      creatorId: 99,
      title: "Kolli Hills — The 70 Bends",
      description: "Iconic weekend twisties climbing 70 hairpin bends.",
      routeSummary: "Bangalore -> Salem -> Kolli Hills",
      rideStyle: "spirited",
      distanceKm: 500,
      maxRiders: 12,
      status: "completed",
      startTime: "2025-11-15T00:00:00Z",
      tags: ["ghats", "medium_300_700"],
      participantIds: [99],
      stops: [],
    },
  ];

  const reservedHandles = new Set(["t2w_archive"]);

  function buildProfileResponse(record: MockRiderRecord) {
    const preferences = [];
    for (const cat of categories) {
      for (const opt of cat.options) {
        if (record.optionIds.includes(opt.id)) {
          preferences.push({
            categoryCode: cat.code,
            categoryName: cat.name,
            optionId: opt.id,
            optionCode: opt.code,
            optionName: opt.name,
          });
        }
      }
    }
    return {
      id: record.id,
      username: record.username,
      displayName: record.displayName,
      avatarUrl: record.avatarUrl,
      bikeModel: record.bikeModel,
      onboardingCompleted: record.onboardingCompleted,
      createdAt: record.createdAt,
      preferences,
    };
  }

  function buildRideSummary(ride: MockRideRecord, viewerId: number | null) {
    const host = riders.find((r) => r.id === ride.creatorId);
    return {
      id: ride.id,
      creatorId: ride.creatorId,
      hostUsername: host?.username ?? "rider",
      hostAvatarUrl: host?.avatarUrl ?? null,
      title: ride.title,
      description: ride.description,
      routeSummary: ride.routeSummary,
      rideStyle: ride.rideStyle,
      distanceKm: ride.distanceKm,
      maxRiders: ride.maxRiders,
      participantCount: ride.participantIds.length,
      stopCount: ride.stops.length,
      joinedByMe: viewerId !== null && ride.participantIds.includes(viewerId),
      status: ride.status,
      startTime: ride.startTime,
      tags: ride.tags,
    };
  }

  function buildRideDetail(ride: MockRideRecord, viewerId: number | null) {
    const canSeePhone =
      viewerId !== null &&
      (ride.creatorId === viewerId || ride.participantIds.includes(viewerId));
    return {
      ride: buildRideSummary(ride, viewerId),
      participants: ride.participantIds
        .map((id) => riders.find((r) => r.id === id))
        .filter((r): r is MockRiderRecord => Boolean(r))
        .map((r) => ({
          riderId: r.id,
          username: r.username,
          displayName: r.displayName,
          avatarUrl: r.avatarUrl,
          bikeModel: r.bikeModel,
          role: r.id === ride.creatorId ? "host" : "rider",
          joinedAt: r.createdAt,
        })),
      stops: ride.stops,
      hostPhone: canSeePhone ? (ride.hostPhone ?? null) : null,
      latestChange: null,
    };
  }

  function findRiderFromAuthHeader(authHeader: string | undefined) {
    if (!authHeader?.startsWith("Bearer mock-jwt-rider-")) return null;
    const id = Number(authHeader.replace("Bearer mock-jwt-rider-", ""));
    return riders.find((r) => r.id === id) ?? null;
  }

  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();
    const authHeader = req.headers()["authorization"];
    const caller = findRiderFromAuthHeader(authHeader);

    if (path === "/api/health" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "ok",
          service: "ridepulse-api",
          database: "connected",
          timestamp: new Date().toISOString(),
        }),
      });
    }

    if (path === "/api/preferences" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ categories }),
      });
    }

    if (path.startsWith("/api/preferences/") && path.endsWith("/options") && method === "POST") {
      if (!caller) {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ error: "unauthorized", message: "Missing Bearer token" }),
        });
      }
      const categoryCode = decodeURIComponent(path.split("/")[3] ?? "");
      const cat = categories.find((c) => c.code === categoryCode);
      const body = req.postDataJSON() as { name: string; description?: string };
      if (!cat) {
        return route.fulfill({ status: 404, body: "{}" });
      }
      const created: MockOption = {
        id: nextOptionId++,
        code: body.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        name: body.name.trim(),
        description: body.description ?? "",
        source: "user",
        sortOrder: 99,
      };
      cat.options.push(created);
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(created),
      });
    }

    if (path === "/api/rides" && method === "GET") {
      const status = url.searchParams.get("status") || "all";
      const optionCode = url.searchParams.get("optionCode") || "";
      const filtered = rides
        .filter((r) => {
          if (status !== "all" && r.status !== status) return false;
          if (optionCode && !r.tags.includes(optionCode)) return false;
          return true;
        })
        .map((r) => buildRideSummary(r, caller?.id ?? null));
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(filtered),
      });
    }

    if (path === "/api/rides" && method === "POST") {
      if (!caller) {
        return route.fulfill({ status: 401, body: "{}" });
      }
      const body = req.postDataJSON() as {
        title: string;
        description?: string;
        routeSummary: string;
        rideStyle: string;
        distanceKm: number | null;
        maxRiders: number | null;
        startTime: string;
        optionIds: number[];
        stops: Array<{ name: string; stopType: string }>;
        hostPhone?: string | null;
      };
      const tagCodes: string[] = [];
      for (const cat of categories) {
        for (const opt of cat.options) {
          if (body.optionIds.includes(opt.id)) tagCodes.push(opt.code);
        }
      }
      const newRide: MockRideRecord = {
        id: nextRideId++,
        creatorId: caller.id,
        title: body.title,
        description: body.description ?? null,
        routeSummary: body.routeSummary,
        rideStyle: body.rideStyle,
        distanceKm: body.distanceKm,
        maxRiders: body.maxRiders,
        status: "planned",
        startTime: body.startTime,
        tags: tagCodes,
        participantIds: [caller.id],
        hostPhone: body.hostPhone ?? null,
        stops: body.stops.map((s, idx) => ({
          id: nextStopId++,
          name: s.name,
          stopType: s.stopType,
          lat: 12.97,
          lng: 77.59,
          orderIndex: idx + 1,
          plannedArrival: null,
        })),
      };
      rides.unshift(newRide);
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(buildRideDetail(newRide, caller.id)),
      });
    }

    const rideDetailMatch = path.match(/^\/api\/rides\/(\d+)$/);
    if (rideDetailMatch && method === "GET") {
      const ride = rides.find((r) => r.id === Number(rideDetailMatch[1]));
      if (!ride) return route.fulfill({ status: 404, body: "{}" });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildRideDetail(ride, caller?.id ?? null)),
      });
    }

    if (rideDetailMatch && method === "PUT") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      const ride = rides.find((r) => r.id === Number(rideDetailMatch[1]));
      if (!ride) return route.fulfill({ status: 404, body: "{}" });
      if (ride.creatorId !== caller.id) {
        return route.fulfill({ status: 403, body: "{}" });
      }
      const body = req.postDataJSON() as {
        title?: string;
        description?: string | null;
        routeSummary?: string;
        rideStyle?: string;
        distanceKm?: number | null;
        maxRiders?: number | null;
        startTime?: string;
        status?: string;
        hostPhone?: string | null;
        hostNote?: string | null;
      };
      const changes: MockNotificationRecord["changes"] = [];
      if (body.routeSummary && body.routeSummary !== ride.routeSummary) {
        changes.push({
          field: "routeSummary",
          label: "Route",
          oldValue: ride.routeSummary,
          newValue: body.routeSummary,
        });
        ride.routeSummary = body.routeSummary;
      }
      if (body.startTime && body.startTime !== ride.startTime) {
        changes.push({
          field: "startTime",
          label: "Start Time",
          oldValue: ride.startTime,
          newValue: body.startTime,
        });
        ride.startTime = body.startTime;
      }
      if (body.title) ride.title = body.title;
      if (body.description !== undefined) ride.description = body.description;
      if (body.rideStyle) ride.rideStyle = body.rideStyle;
      if (body.distanceKm !== undefined) ride.distanceKm = body.distanceKm;
      if (body.maxRiders !== undefined) ride.maxRiders = body.maxRiders;
      if (body.status) ride.status = body.status;
      if (body.hostPhone !== undefined) ride.hostPhone = body.hostPhone || null;

      if (ride.status !== "completed") {
        const changeEvtId = nextChangeEventId++;
        for (const pid of ride.participantIds) {
          if (pid === caller.id) continue;
          notifications.unshift({
            id: nextNotificationId++,
            recipientRiderId: pid,
            rideId: ride.id,
            rideTitle: ride.title,
            changeEventId: changeEvtId,
            type: ride.status === "cancelled" ? "TRIP_CANCELLED" : "TRIP_UPDATED",
            actorRiderId: caller.id,
            actorUsername: caller.username,
            actorDisplayName: caller.displayName,
            title: `Trip Updated: ${ride.title}`,
            message: `@${caller.username} updated trip details. Please confirm if you agree or request a callback.`,
            hostNote: body.hostNote ?? null,
            hostPhone: ride.hostPhone ?? null,
            changes,
            agreementStatus: ride.status === "cancelled" ? "NONE" : "PENDING",
            callbackPhone: null,
            callbackNote: null,
            isRead: false,
            createdAt: new Date().toISOString(),
            respondedAt: null,
          });
        }
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildRideDetail(ride, caller.id)),
      });
    }

    if (path === "/api/notifications" && method === "GET") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      const mine = notifications.filter((n) => n.recipientRiderId === caller.id);
      const unreadCount = mine.filter((n) => !n.isRead).length;
      const pendingActionCount = mine.filter(
        (n) => n.agreementStatus === "PENDING"
      ).length;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          unreadCount,
          pendingActionCount,
          notifications: mine,
        }),
      });
    }

    if (path === "/api/notifications/stream" && method === "GET") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      return route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: `event: connected\ndata: ${JSON.stringify({ riderId: caller.id })}\n\n`,
      });
    }

    const notifRespondMatch = path.match(/^\/api\/notifications\/(\d+)\/respond$/);
    if (notifRespondMatch && method === "POST") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      const notif = notifications.find(
        (n) => n.id === Number(notifRespondMatch[1]) && n.recipientRiderId === caller.id
      );
      if (!notif) return route.fulfill({ status: 404, body: "{}" });
      const body = req.postDataJSON() as {
        action: "AGREE" | "REQUEST_CALLBACK";
        callbackPhone?: string | null;
        callbackNote?: string | null;
      };
      notif.agreementStatus =
        body.action === "AGREE" ? "AGREED" : "CALLBACK_REQUESTED";
      notif.callbackPhone = body.callbackPhone ?? null;
      notif.callbackNote = body.callbackNote ?? null;
      notif.isRead = true;
      notif.respondedAt = new Date().toISOString();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(notif),
      });
    }

    const notifReadMatch = path.match(/^\/api\/notifications\/(\d+)\/read$/);
    if (notifReadMatch && method === "POST") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      const notif = notifications.find(
        (n) => n.id === Number(notifReadMatch[1]) && n.recipientRiderId === caller.id
      );
      if (!notif) return route.fulfill({ status: 404, body: "{}" });
      notif.isRead = true;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(notif),
      });
    }

    if (path === "/api/notifications/read-all" && method === "POST") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      let count = 0;
      for (const n of notifications) {
        if (n.recipientRiderId === caller.id && !n.isRead) {
          n.isRead = true;
          count++;
        }
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ markedRead: count }),
      });
    }

    const rideJoinMatch = path.match(/^\/api\/rides\/(\d+)\/join$/);
    if (rideJoinMatch) {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      const ride = rides.find((r) => r.id === Number(rideJoinMatch[1]));
      if (!ride) return route.fulfill({ status: 404, body: "{}" });

      if (method === "POST") {
        if (!ride.participantIds.includes(caller.id)) {
          ride.participantIds.push(caller.id);
        }
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildRideDetail(ride, caller.id)),
        });
      }
      if (method === "DELETE") {
        ride.participantIds = ride.participantIds.filter((id) => id !== caller.id);
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildRideDetail(ride, caller.id)),
        });
      }
    }

    if (path === "/api/auth/google" && method === "POST") {
      const body = req.postDataJSON() as { accessToken?: string };
      if (body.accessToken === "ya29.existing_rider") {
        const existing = riders[0]!;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            status: "AUTHENTICATED",
            token: `mock-jwt-rider-${existing.id}`,
            rider: buildProfileResponse(existing),
            onboardingToken: null,
            prefill: null,
          }),
        });
      }

      if (body.accessToken === "ya29.vikram_rider") {
        const vikram = riders.find((r) => r.username === "vikram_adv");
        if (vikram) {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              status: "AUTHENTICATED",
              token: `mock-jwt-rider-${vikram.id}`,
              rider: buildProfileResponse(vikram),
              onboardingToken: null,
              prefill: null,
            }),
          });
        }
      }

      if (body.accessToken === "ya29.new_rider") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            status: "ONBOARDING_REQUIRED",
            token: null,
            rider: null,
            onboardingToken: "mock-onboarding-jwt-vikram",
            prefill: {
              displayName: "Vikram Rao",
              avatarUrl: "https://example.com/vikram-google.png",
              suggestedUsername: "vikram_rao",
            },
          }),
        });
      }

      return route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: "unauthorized", message: "Invalid Google token" }),
      });
    }

    if (path === "/api/auth/complete-signup" && method === "POST") {
      const body = req.postDataJSON() as {
        onboardingToken: string;
        username: string;
        displayName: string;
        avatarUrl: string | null;
        bikeModel: string;
        optionIds: number[];
      };
      const newRecord: MockRiderRecord = {
        id: nextRiderId++,
        googleSub: "sub-new-vikram",
        username: body.username,
        displayName: body.displayName || null,
        avatarUrl: body.avatarUrl,
        bikeModel: body.bikeModel || null,
        onboardingCompleted: true,
        createdAt: new Date().toISOString(),
        optionIds: body.optionIds,
      };
      riders.push(newRecord);
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          token: `mock-jwt-rider-${newRecord.id}`,
          rider: buildProfileResponse(newRecord),
        }),
      });
    }

    if (path === "/api/riders/check-username" && method === "GET") {
      const candidate = (url.searchParams.get("username") || "").trim();
      const valid = /^[a-zA-Z0-9_]{3,30}$/.test(candidate);
      if (!valid) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            username: candidate,
            valid: false,
            available: false,
            message: "Use 3-30 letters, numbers, or underscores",
          }),
        });
      }
      const taken =
        reservedHandles.has(candidate.toLowerCase()) ||
        riders.some(
          (r) =>
            r.username.toLowerCase() === candidate.toLowerCase() &&
            r.id !== caller?.id
        );
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          username: candidate,
          valid: true,
          available: !taken,
          message: taken ? "Handle is already taken" : "Handle is available",
        }),
      });
    }

    const riderByIdMatch = path.match(/^\/api\/riders\/(\d+)$/);
    if (riderByIdMatch && method === "GET") {
      const targetId = Number(riderByIdMatch[1]);
      const foundRider = riders.find((r) => r.id === targetId);
      if (!foundRider) {
        return route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({ error: "not_found", message: "Rider not found" }),
        });
      }
      const baseProfile = buildProfileResponse(foundRider);
      if (!caller) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            id: baseProfile.id,
            username: baseProfile.username,
            displayName: baseProfile.displayName,
            avatarUrl: baseProfile.avatarUrl,
            bikeModel: baseProfile.bikeModel,
            createdAt: baseProfile.createdAt,
            preferences: [],
            rides: [],
          }),
        });
      }
      const riderRides = rides
        .filter(
          (r) =>
            r.creatorId === foundRider.id ||
            r.participantIds.includes(foundRider.id)
        )
        .map((r) => buildRideSummary(r, caller.id));
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: baseProfile.id,
          username: baseProfile.username,
          displayName: baseProfile.displayName,
          avatarUrl: baseProfile.avatarUrl,
          bikeModel: baseProfile.bikeModel,
          createdAt: baseProfile.createdAt,
          preferences: baseProfile.preferences,
          rides: riderRides,
        }),
      });
    }

    if (path === "/api/riders/me" && method === "GET") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildProfileResponse(caller)),
      });
    }

    if (path === "/api/riders/me" && method === "PUT") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      const body = req.postDataJSON() as {
        username: string;
        displayName: string;
        avatarUrl: string | null;
        bikeModel: string;
      };
      caller.username = body.username;
      caller.displayName = body.displayName || null;
      caller.avatarUrl = body.avatarUrl;
      caller.bikeModel = body.bikeModel || null;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildProfileResponse(caller)),
      });
    }

    if (path === "/api/riders/me/preferences" && method === "PUT") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      const body = req.postDataJSON() as { optionIds: number[] };
      caller.optionIds = body.optionIds;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildProfileResponse(caller).preferences),
      });
    }

    if (path === "/api/friends" && method === "GET") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          friends: [],
          incomingRequests: [],
          outgoingRequests: [],
        }),
      });
    }

    if (path === "/api/friends/suggestions" && method === "GET") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    }

    const friendStatusMatch = path.match(/^\/api\/friends\/status\/(\d+)$/);
    if (friendStatusMatch && method === "GET") {
      if (!caller) return route.fulfill({ status: 401, body: "{}" });
      const targetId = Number(friendStatusMatch[1]);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          targetRiderId: targetId,
          status: caller.id === targetId ? "SELF" : "NONE",
        }),
      });
    }

    if (path === "/api/events/stream" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: `event: connected\ndata: ${JSON.stringify({
          authenticated: Boolean(caller),
          riderId: caller?.id ?? 0,
        })}\n\n`,
      });
    }

    return route.fulfill({ status: 404, body: "{}" });
  });
}
