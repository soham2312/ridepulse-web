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

export async function installMockRidePulseApi(page: Page) {
  let nextRiderId = 2;
  let nextOptionId = 200;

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

  const rides = [
    {
      id: 1,
      title: "#038 Heritage Trail — Ajanta & Ellora",
      description: "8-day Deccan plateau heritage expedition.",
      routeSummary: "Bangalore -> Bijapur -> Aurangabad",
      rideStyle: "touring",
      distanceKm: 2500,
      status: "active",
      startTime: "2026-12-28T00:30:00Z",
      tags: ["highway", "multi_day"],
    },
    {
      id: 2,
      title: "#039 Ride to Coast — Palolem & Goa",
      description: "Annual multi-day coastal run hitting Konkan sea highways.",
      routeSummary: "Bangalore -> Honnavar -> Palolem Beach",
      rideStyle: "touring",
      distanceKm: 1100,
      status: "planned",
      startTime: "2027-01-23T00:00:00Z",
      tags: ["coastal", "long_700_1200"],
    },
    {
      id: 3,
      title: "Kolli Hills — The 70 Bends",
      description: "Iconic weekend twisties climbing 70 hairpin bends.",
      routeSummary: "Bangalore -> Salem -> Kolli Hills",
      rideStyle: "spirited",
      distanceKm: 500,
      status: "completed",
      startTime: "2025-11-15T00:00:00Z",
      tags: ["ghats", "medium_300_700"],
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
      const caller = findRiderFromAuthHeader(authHeader);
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
      const filtered = rides.filter((r) => {
        if (status !== "all" && r.status !== status) return false;
        if (optionCode && !r.tags.includes(optionCode)) return false;
        return true;
      });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(filtered),
      });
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
      const caller = findRiderFromAuthHeader(authHeader);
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

    if (path === "/api/riders/me" && method === "GET") {
      const caller = findRiderFromAuthHeader(authHeader);
      if (!caller) {
        return route.fulfill({ status: 401, body: "{}" });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildProfileResponse(caller)),
      });
    }

    if (path === "/api/riders/me" && method === "PUT") {
      const caller = findRiderFromAuthHeader(authHeader);
      if (!caller) {
        return route.fulfill({ status: 401, body: "{}" });
      }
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
      const caller = findRiderFromAuthHeader(authHeader);
      if (!caller) {
        return route.fulfill({ status: 401, body: "{}" });
      }
      const body = req.postDataJSON() as { optionIds: number[] };
      caller.optionIds = body.optionIds;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildProfileResponse(caller).preferences),
      });
    }

    return route.fulfill({ status: 404, body: "{}" });
  });
}
