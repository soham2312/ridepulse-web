import { expect, test } from "@playwright/test";
import { installMockRidePulseApi } from "./fixtures/mockApi";

test.describe("Authenticated Rider Profile, Avatar Change & Custom Preferences", () => {
  test.beforeEach(async ({ page }) => {
    await installMockRidePulseApi(page);
  });

  test("allows logged-in rider to change avatar, update motorcycle, and add custom Level 2 preferences", async ({
    page,
  }) => {
    // Authenticate returning rider
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/);

    // Navigate to My Profile & Ride DNA
    await page.getByRole("link", { name: "My Profile & Ride DNA" }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Ghats & Hairpins")).toBeVisible();

    // Open Avatar & Profile Editor
    await page
      .getByRole("button", { name: /Change Avatar & Edit Profile/ })
      .click();

    // Switch avatar to Himalayan ADV emblem & update motorcycle
    await page.getByRole("button", { name: "Himalayan ADV" }).click();
    await page.getByRole("button", { name: "KTM 390 Adventure" }).click();
    await page
      .getByRole("button", { name: "Save Profile & Avatar" })
      .click();

    await expect(page.getByText("Profile & avatar updated.")).toBeVisible();
    await expect(page.getByText("KTM 390 Adventure").first()).toBeVisible();

    // Open Two-Level Ride DNA Editor and add a custom Level 2 option
    await page
      .getByRole("button", { name: /Edit Preferences & Add Tags/ })
      .click();

    await page
      .getByPlaceholder("Add custom terrain & road type...")
      .fill("Misty Estate Switchbacks");
    await page.getByRole("button", { name: "Add", exact: true }).first().click();

    await expect(
      page.getByRole("button", { name: "Misty Estate Switchbacks" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Save Ride DNA" }).click();
    await expect(page.getByText("Ride DNA preferences updated.")).toBeVisible();
    await expect(page.getByText("Misty Estate Switchbacks")).toBeVisible();
  });
});
