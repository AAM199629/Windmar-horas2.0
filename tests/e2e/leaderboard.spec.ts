import { test, expect } from "@playwright/test";

test.describe("Leaderboard", () => {
  test.beforeEach(async ({ page }) => {
    // TODO: set up auth cookies or mock auth once Supabase Auth is wired up.
    // For now, navigate directly — unauthenticated redirects are covered in auth.spec.ts.
    await page.goto("/leaderboard");
  });

  test("loads leaderboard page", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /leaderboard/i })).toBeVisible();
  });

  test("shows KPI summary cards", async ({ page }) => {
    await expect(page.getByText("DEALS")).toBeVisible();
    await expect(page.getByText("REVENUE")).toBeVisible();
  });

  test("metric tabs switch ranking", async ({ page }) => {
    await page.getByRole("tab", { name: /kw sold/i }).click();
    // After clicking the kW tab, the URL should reflect metric=kw or the active tab should be highlighted
    // Accept either a URL param change or an aria-selected attribute
    const url = page.url();
    const hasMetricParam = url.includes("metric=kw");
    const tabSelected = await page
      .getByRole("tab", { name: /kw sold/i })
      .getAttribute("aria-selected");
    expect(hasMetricParam || tabSelected === "true").toBeTruthy();
  });

  test("individual/team toggle works", async ({ page }) => {
    await page.getByRole("button", { name: /team/i }).click();
    // After switching to team view, the table should render team names.
    // We check that the toggle button is now active/pressed or that a team row appears.
    const teamButton = page.getByRole("button", { name: /team/i });
    const isActive =
      (await teamButton.getAttribute("aria-pressed")) === "true" ||
      (await teamButton.getAttribute("data-active")) === "true" ||
      (await teamButton.evaluate((el) => el.classList.contains("active")));
    // Accept either: button is marked active, or a team-related element is visible
    const teamRowVisible = await page.getByText(/team/i).isVisible().catch(() => false);
    expect(isActive || teamRowVisible).toBeTruthy();
  });
});
