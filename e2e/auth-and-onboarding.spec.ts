import { expect, test } from "@playwright/test";
import { installMockRidePulseApi } from "./fixtures/mockApi";

test.describe("Google OAuth Redirect Fix, Login & New Rider Onboarding", () => {
  test.beforeEach(async ({ page }) => {
    await installMockRidePulseApi(page);
  });

  test("Google Sign-Up button navigates via popup-free OAuth2 redirect even when window.open is broken", async ({
    page,
  }) => {
    await page.goto("/signup");

    // Simulate a hostile popup-blocking browser extension that breaks `window.open` (`d.open is not a function`)
    await page.evaluate(() => {
      // @ts-expect-error intentionally corrupt window.open to reproduce extension behavior
      window.open = null;
    });

    let capturedOAuthUrl = "";
    await page.route("https://accounts.google.com/o/oauth2/v2/auth**", async (route) => {
      capturedOAuthUrl = route.request().url();
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html><body>Mock Google OAuth Page</body></html>",
      });
    });

    await page
      .getByRole("button", { name: "Continue with Google to Sign Up" })
      .click();

    await expect.poll(() => capturedOAuthUrl).toContain(
      "https://accounts.google.com/o/oauth2/v2/auth"
    );
    const parsed = new URL(capturedOAuthUrl);
    expect(parsed.searchParams.get("client_id")).toBe(
      "123456789012-ridepulsee2eclient.apps.googleusercontent.com"
    );
    expect(parsed.searchParams.get("redirect_uri")).toContain("/auth/callback");
    expect(parsed.searchParams.get("response_type")).toBe("token");
    expect(parsed.searchParams.get("state")).toMatch(/^signup:/);
  });

  test("existing rider Google login opens Trips Home directly with Ride DNA match filter and sign-out", async ({
    page,
  }) => {
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("Welcome back, @soham_rides!")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /@soham_rides/ })
    ).toBeVisible();

    // Filter trips to only those matching the rider's saved Ride DNA
    await page
      .getByRole("button", { name: "Matched to My Ride DNA" })
      .click();
    await expect(page.getByText("Kolli Hills — The 70 Bends")).toBeVisible();
    await expect(page.getByText("2 DNA matches")).toBeVisible();
    await expect(
      page.getByText("#038 Heritage Trail — Ajanta & Ellora")
    ).toHaveCount(0);

    // Sign out returns to guest read-only view
    await page.getByRole("button", { name: /Sign Out/ }).click();
    await expect(
      page.getByText("Guest Read-Only Preview • Sign in to build your Ride DNA")
    ).toBeVisible();
  });

  test("new rider Google sign-up opens /onboarding, customizes avatar & bike, creates account, and redirects to Home", async ({
    page,
  }) => {
    await page.goto(
      "/auth/callback#access_token=ya29.new_rider&token_type=Bearer&state=signup:e2e"
    );

    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(
      page.getByRole("heading", {
        name: "Set up your RidePulse identity & Ride DNA",
      })
    ).toBeVisible();

    // Prefilled from Google
    const handleInput = page.locator("#onboarding-username");
    await expect(handleInput).toHaveValue("vikram_rao");
    await expect(page.locator("#onboarding-display-name")).toHaveValue(
      "Vikram Rao"
    );

    // Verify taken handle validation blocks submission
    await handleInput.fill("t2w_archive");
    await expect(page.getByText("Handle is already taken")).toBeVisible();

    // Switch to a fresh available handle
    await handleInput.fill("vikram_adv");
    await expect(page.getByText("Handle is available")).toBeVisible();

    // Customize avatar: pick Apex Helmet preset, verify Google photo reset appears
    await page.getByRole("button", { name: "Apex Helmet" }).click();
    await expect(
      page.getByRole("button", { name: "Use Google Photo" })
    ).toBeVisible();

    // Select motorcycle quick-pick chip
    await page
      .getByRole("button", { name: "Royal Enfield Himalayan 450" })
      .click();
    await expect(page.locator("#onboarding-bike")).toHaveValue(
      "Royal Enfield Himalayan 450"
    );

    // Pick two-level preferences
    await page.getByRole("button", { name: "Ghats & Hairpins" }).click();
    await page.getByRole("button", { name: "300 - 700 km" }).click();
    await expect(page.getByText("2 selected")).toBeVisible();

    // Submit profile creation -> redirects immediately to Home ("/")
    await page
      .getByRole("button", { name: /Create Profile & Open Trips/ })
      .click();

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByText(/Rider profile @vikram_adv created!/)
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /@vikram_adv/ })).toBeVisible();
  });
});
