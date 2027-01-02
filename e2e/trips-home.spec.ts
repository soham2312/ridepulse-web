import { expect, test } from "@playwright/test";
import { installMockRidePulseApi } from "./fixtures/mockApi";

test.describe("Trips Home & Guest Read-Only Experience", () => {
  test.beforeEach(async ({ page }) => {
    await installMockRidePulseApi(page);
  });

  test("renders ongoing, upcoming, and completed trips with instant status tabs, two-level filters, and search", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByText("Guest Read-Only Preview • Sign in to build your Ride DNA")
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Log In", exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sign Up", exact: true })
    ).toBeVisible();

    // All 3 seeded statuses visible under All Trips
    await expect(
      page.getByText("#038 Heritage Trail — Ajanta & Ellora")
    ).toBeVisible();
    await expect(
      page.getByText("#039 Ride to Coast — Palolem & Goa")
    ).toBeVisible();
    await expect(page.getByText("Kolli Hills — The 70 Bends")).toBeVisible();

    // Switch to Ongoing tab
    await page.getByRole("tab", { name: /Ongoing/ }).click();
    await expect(
      page.getByText("#038 Heritage Trail — Ajanta & Ellora")
    ).toBeVisible();
    await expect(
      page.getByText("#039 Ride to Coast — Palolem & Goa")
    ).toHaveCount(0);

    // Switch to Upcoming tab
    await page.getByRole("tab", { name: /Upcoming/ }).click();
    await expect(
      page.getByText("#039 Ride to Coast — Palolem & Goa")
    ).toBeVisible();
    await expect(page.getByText("Kolli Hills — The 70 Bends")).toHaveCount(0);

    // Switch back to All Trips and filter by Level 2 preference chip
    await page.getByRole("tab", { name: /All Trips/ }).click();
    await page.getByRole("button", { name: "Ghats & Hairpins" }).click();
    await expect(page.getByText("Kolli Hills — The 70 Bends")).toBeVisible();
    await expect(
      page.getByText("#039 Ride to Coast — Palolem & Goa")
    ).toHaveCount(0);

    // Reset filter and test instant text search
    await page.getByRole("button", { name: "Reset" }).click();
    await page
      .getByPlaceholder("Search by route, hill station, destination, or #tag...")
      .fill("Palolem");
    await expect(
      page.getByText("#039 Ride to Coast — Palolem & Goa")
    ).toBeVisible();
    await expect(page.getByText("Kolli Hills — The 70 Bends")).toHaveCount(0);
  });

  test("enforces strict guest read-only route guards on /profile and /onboarding", async ({
    page,
  }) => {
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/signup$/);
  });

  test("defaults to dark mode and toggles cleanly between light and dark mode with persistence", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.getByRole("button", { name: "Switch to light mode" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    // Reload preserves light mode without reverting
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});
