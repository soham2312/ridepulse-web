import { expect, test } from "@playwright/test";
import { installMockRidePulseApi } from "./fixtures/mockApi";

test.describe("Trip Edit, 1-to-N Change Notifications & Agree / Callback Flow", () => {
  test.beforeEach(async ({ page }) => {
    await installMockRidePulseApi(page);
  });

  test("host posts and edits a trip, and joined rider agrees or requests callback from notification bell", async ({
    page,
  }) => {
    // 1. Authenticate as @soham_rides and host a new trip
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });

    const bellBtn = page.getByRole("button", { name: "Trip notifications" });
    await expect(bellBtn).toBeVisible();

    await page.getByRole("button", { name: "Post a Ride" }).click();
    await page
      .getByPlaceholder("e.g. Nandi Sunrise & Coffee Run")
      .fill("Yercaud Hairpins Dawn Pack");
    await page
      .getByPlaceholder("e.g. Bangalore -> Nandi Hills -> Lepakshi")
      .fill("Bangalore -> Salem -> Yercaud");
    await page
      .getByPlaceholder("Optional: +91 98765 43210")
      .fill("+919876543210");
    await page
      .getByPlaceholder("Stop name (e.g. Hebbal Shell Pump)")
      .first()
      .fill("Silk Board Flyover");
    await page.getByRole("button", { name: "Publish Trip" }).click();

    // TripDetailModal opens automatically with host "Edit & Notify Pack" button
    const tripDialog = page.getByRole("dialog", { name: "Trip details" });
    await expect(
      tripDialog.getByRole("heading", { name: "Yercaud Hairpins Dawn Pack" })
    ).toBeVisible();
    await expect(
      tripDialog.getByRole("button", { name: "Edit & Notify Pack" })
    ).toBeVisible();

    // Close detail modal and sign out so a second rider can join
    await page.getByRole("button", { name: "Close trip details" }).click();
    await page.getByRole("button", { name: /Sign Out/ }).click();

    // 2. Second rider (@vikram_adv) signs up and joins the hosted trip
    await page.goto(
      "/auth/callback#access_token=ya29.new_rider&token_type=Bearer&state=signup:e2e"
    );
    await page.locator("#onboarding-username").fill("vikram_adv");
    await page.getByRole("button", { name: "Ghats & Hairpins" }).click();
    await page
      .getByRole("button", { name: /Create Profile & Open Trips/ })
      .click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByText("Yercaud Hairpins Dawn Pack").first().click();
    await page.getByRole("button", { name: "Join This Ride" }).click();
    await expect(page.getByRole("button", { name: "Leave Ride" })).toBeVisible();
    await page.getByRole("button", { name: "Close trip details" }).click();
    await page.getByRole("button", { name: /Sign Out/ }).click();

    // 3. Host logs back in and edits the trip with a change reason
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });

    await page.getByText("Yercaud Hairpins Dawn Pack").first().click();
    await page.getByRole("button", { name: "Edit & Notify Pack" }).click();
    await page
      .getByPlaceholder(
        "e.g. Shifting rollout by 45 mins due to dense morning fog..."
      )
      .fill("Rerouting via Hosur highway due to roadwork.");
    await page
      .locator('input[value="Bangalore -> Salem -> Yercaud"]')
      .fill("Bangalore -> Hosur -> Krishnagiri -> Yercaud");
    await page
      .getByRole("button", { name: /Save & Notify 1 Rider/ })
      .click();

    await expect(
      page.getByText("Bangalore -> Hosur -> Krishnagiri -> Yercaud").first()
    ).toBeVisible();
    await page.getByRole("button", { name: "Close trip details" }).click();
    await page.getByRole("button", { name: /Sign Out/ }).click();

    // 4. Joined rider (@vikram_adv) logs in, sees pending badge on Notification Bell, and requests a callback / agrees
    await page.goto(
      "/auth/callback#access_token=ya29.vikram_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/);

    const vikramBell = page.getByRole("button", { name: "Trip notifications" });
    await expect(vikramBell).toContainText("1");
    await vikramBell.click();

    const notifDialog = page.getByRole("dialog", {
      name: "Trip notifications and change agreements",
    });
    await expect(
      notifDialog.getByText("Trip Updated: Yercaud Hairpins Dawn Pack")
    ).toBeVisible();
    await expect(
      notifDialog.getByText(/Rerouting via Hosur highway due to roadwork/)
    ).toBeVisible();
    await expect(
      notifDialog.getByRole("link", { name: "Call Host" })
    ).toHaveAttribute("href", "tel:+919876543210");

    // Rider clicks Disagree / Request Callback first, then submits callback request
    await notifDialog
      .getByRole("button", { name: "Disagree / Request Callback" })
      .click();
    await notifDialog
      .getByPlaceholder("Your phone (e.g. +91 98765 43210)")
      .fill("+919988776655");
    await notifDialog
      .getByPlaceholder("Reason / question for host...")
      .fill("Please call me about Hosur toll meetup timing.");
    await notifDialog
      .getByRole("button", { name: "Send Callback Request" })
      .click();

    await expect(notifDialog.getByText("Callback Requested")).toBeVisible();

    // Rider can also switch to Agree to Changes once discussed
    await notifDialog
      .getByRole("button", { name: "Agree to Changes" })
      .click();
    await expect(notifDialog.getByText("Agreed to Changes")).toBeVisible();
  });

  test("responsive layout works cleanly on 375px mobile without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByRole("button", { name: "Trip notifications" }).click();
    const notifDialog = page.getByRole("dialog", {
      name: "Trip notifications and change agreements",
    });
    await expect(notifDialog).toBeVisible();
    await notifDialog
      .getByRole("button", { name: "Close notifications" })
      .click();
  });
});
