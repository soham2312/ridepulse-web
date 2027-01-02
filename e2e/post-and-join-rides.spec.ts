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

    // 2. Post a brand-new trip from sticky Navbar "+ Post a Ride" (must portal outside backdrop-blur header so y >= 0)
    await page.getByRole("navigation").getByRole("button", { name: "Post a Ride" }).click();
    const postDialog = page.getByRole("dialog", { name: "Post a new trip" });
    await expect(postDialog).toBeVisible();
    const dialogBox = await postDialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox!.y).toBeGreaterThanOrEqual(0);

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
    await page
      .getByRole("dialog", { name: "Trip details" })
      .getByRole("button", { name: "Close", exact: true })
      .click();

    // 3. Profile page shows "+ Post a Ride" and marks hosted trips with "(Host)"
    await page.goto("/profile");
    await expect(
      page.getByRole("main").getByRole("button", { name: "Post a Ride" })
    ).toBeVisible();
    const myHostedRide = page
      .getByRole("button", { name: /Nandi Sunrise & Coffee Run/ });
    await expect(myHostedRide).toBeVisible();
    await expect(myHostedRide.getByText("(Host)")).toBeVisible();
  });

  test("Pack Roster links open minimal modal for guests, full rides modal for logged-in riders, and /riders/[username] on direct tab open", async ({
    page,
  }) => {
    // 1. Logged-out guest: clicking anywhere on the card title/body opens TripDetailModal; left-clicking roster opens minimal modal
    await page.goto("/");
    const coastCard = page
      .locator("article")
      .filter({ hasText: "#039 Ride to Coast — Palolem & Goa" });
    await coastCard.getByRole("heading", { name: "#039 Ride to Coast — Palolem & Goa" }).click();

    const detailDialog = page.getByRole("dialog", { name: "Trip details" });
    await expect(detailDialog).toBeVisible();

    const rosterLink = detailDialog.getByRole("link", { name: /@t2w_archive/ });
    await expect(rosterLink).toHaveAttribute("href", "/riders/t2w_archive");
    await rosterLink.click();

    const riderModal = page.getByRole("dialog", { name: "T2W Archive profile" });
    await expect(riderModal).toBeVisible();
    await expect(riderModal.getByText("Community Archive")).toBeVisible();
    await expect(riderModal.getByText(/Rides \(/)).toHaveCount(0);
    await riderModal.getByRole("button", { name: "Close rider profile" }).click();

    // 2. Logged-in rider: modal shows Rides (...) list, and opening /riders/t2w_archive directly renders full profile (calling DB by riderId 99)
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/);

    await page
      .locator("article")
      .filter({ hasText: "#039 Ride to Coast — Palolem & Goa" })
      .getByRole("button", { name: "View & Join" })
      .click();

    await page
      .getByRole("dialog", { name: "Trip details" })
      .getByRole("link", { name: /@t2w_archive/ })
      .click();

    const authedModal = page.getByRole("dialog", { name: "T2W Archive profile" });
    await expect(authedModal).toBeVisible();
    await expect(authedModal.getByText("Rides (3)")).toBeVisible();

    // Simulating opening /riders/t2w_archive in another tab renders the full-window profile
    await page.goto("/riders/t2w_archive");
    await expect(page).toHaveURL(/\/riders\/t2w_archive$/);
    await expect(
      page.getByRole("heading", { name: "T2W Archive" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pack Expeditions & Rides" })
    ).toBeVisible();
  });
});
