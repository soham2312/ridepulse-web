import { expect, test } from "@playwright/test";
import { installMockRidePulseApi } from "./fixtures/mockApi";

test.describe("Authenticated Rider Profile, Avatar Change & Riding Style", () => {
  test.beforeEach(async ({ page }) => {
    await installMockRidePulseApi(page);
  });

  test("clicks navbar avatar pill to open /profile, changes avatar, updates motorcycle, and adds custom tags", async ({
    page,
  }) => {
    // Authenticate returning rider
    await page.goto(
      "/auth/callback#access_token=ya29.existing_rider&token_type=Bearer&state=login:e2e"
    );
    await expect(page).toHaveURL(/\/$/);

    // Navbar should NOT show "My Profile & Ride DNA" link — click the @soham_rides avatar pill directly
    await expect(
      page.getByRole("link", { name: "My Profile & Ride DNA" })
    ).toHaveCount(0);
    await page.getByRole("link", { name: /@soham_rides/ }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Ghats & Hairpins")).toBeVisible();

    // Open Edit Profile & Avatar panel
    await page
      .getByRole("button", { name: /Edit Profile & Avatar/ })
      .click();

    // Switch avatar to Himalayan ADV emblem & update motorcycle
    await page.getByRole("button", { name: "Himalayan ADV" }).click();
    await page.getByRole("button", { name: "KTM 390 Adventure" }).click();
    await page.getByRole("button", { name: "Save Changes" }).click();

    await expect(page.getByText("Profile & avatar updated.")).toBeVisible();
    await expect(page.getByText("KTM 390 Adventure").first()).toBeVisible();

    // Open Riding Style editor and add a custom tag
    await page
      .getByRole("button", { name: /Tune Style & Add Tags/ })
      .click();

    await page
      .getByPlaceholder("Add custom terrain & road type...")
      .fill("Misty Estate Switchbacks");
    await page.getByRole("button", { name: "Add", exact: true }).first().click();

    await expect(
      page.getByRole("button", { name: "Misty Estate Switchbacks" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Save Riding Style" }).click();
    await expect(page.getByText("Riding style preferences saved.")).toBeVisible();
    await expect(page.getByText("Misty Estate Switchbacks")).toBeVisible();

    // Clicking "Edit My Profile" on /riders/soham_rides opens the abstracted RiderProfileEditor directly in place
    await page.goto("/riders/soham_rides");
    await expect(page).toHaveURL(/\/riders\/soham_rides$/);
    await page.getByRole("button", { name: "Edit My Profile" }).click();
    await expect(
      page.getByRole("heading", { name: "Edit Rider Profile & Garage" })
    ).toBeVisible();
  });
});
