import { expect, test } from "@playwright/test";
import { installMockRidePulseApi } from "./fixtures/mockApi";

test.describe("Cut 2: Post a Trip, View Stops & Roster, Join & Leave", () => {
  test.beforeEach(async ({ page }) => {
    await installMockRidePulseApi(page);
  });

  test("logged-in rider posts a new trip with planned stops, and joins & leaves an upcoming trip", async ({
    page,
  }) => {
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/);

    // 1. Join an existing upcoming trip via TripDetailModal
    const coastCard = page
      .locator("article")
      .filter({ hasText: "#039 Ride to Coast — Palolem & Goa" });
    await coastCard.getByRole("button", { name: "View & Join" }).click();

    const detailDialog = page.getByRole("dialog", { name: "Trip details" });
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog.getByText("NICE Road Tumkur Meetup")).toBeVisible();
    await expect(detailDialog.getByText("Palolem Beach Camp")).toBeVisible();

    await detailDialog.getByRole("button", { name: "Join This Ride" }).click();
    await expect(detailDialog.getByRole("button", { name: "Leave Ride" })).toBeVisible();
    await expect(detailDialog.getByText("@soham_rides")).toBeVisible();

    // Leave the ride and close modal
    await detailDialog.getByRole("button", { name: "Leave Ride" }).click();
    await expect(detailDialog.getByRole("button", { name: "Join This Ride" })).toBeVisible();
    await detailDialog.getByRole("button", { name: "Close", exact: true }).click();

    // 2. Post a brand-new trip with stops
    await page.getByRole("button", { name: "Post a Trip" }).click();
    const postDialog = page.getByRole("dialog", { name: "Post a new trip" });
    await expect(postDialog).toBeVisible();

    await postDialog
      .getByPlaceholder("e.g. Nandi Sunrise & Coffee Run")
      .fill("Nandi Sunrise & Coffee Run");
    await postDialog
      .getByPlaceholder("e.g. Bangalore -> Nandi Hills -> Lepakshi")
      .fill("Hebbal -> Nandi Hills");

    const stopInputs = postDialog.getByPlaceholder(
      "Stop name (e.g. Hebbal Shell Pump)"
    );
    await stopInputs.nth(0).fill("Esteem Mall Meetup");
    await stopInputs.nth(1).fill("Nandi Peak Viewpoint");

    await postDialog.getByRole("button", { name: "Publish Trip" }).click();

    // Opens the newly created trip detail modal automatically
    await expect(page.getByRole("dialog", { name: "Trip details" })).toBeVisible();
    await expect(
      page.getByRole("dialog", { name: "Trip details" }).getByText("Esteem Mall Meetup")
    ).toBeVisible();
    await expect(
      page.getByRole("dialog", { name: "Trip details" }).getByText("You are hosting this trip")
    ).toBeVisible();
  });

  test("clicking a rider in Pack Roster opens their full-window /riders/[username] profile page", async ({
    page,
  }) => {
    await page.goto("/");
    const coastCard = page
      .locator("article")
      .filter({ hasText: "#039 Ride to Coast — Palolem & Goa" });
    await coastCard.getByRole("button", { name: "View & Join" }).click();

    const detailDialog = page.getByRole("dialog", { name: "Trip details" });
    await expect(detailDialog).toBeVisible();
    await detailDialog.getByRole("button", { name: /@t2w_archive/ }).click();

    await expect(page).toHaveURL(/\/riders\/t2w_archive$/);
    await expect(
      page.getByRole("heading", { name: "T2W Archive" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pack Expeditions & Rides" })
    ).toBeVisible();
  });
});
