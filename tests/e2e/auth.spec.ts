import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test("unauthenticated visit to /dashboard redirects to /login", async ({ page }) => {
    await page.goto("/dashboard");
    // Should be redirected — accept /login or /auth/login
    await expect(page).toHaveURL(/\/login/);
  });

  test("login page has email and password fields", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
  });

  test("invalid credentials show an error message", async ({ page }) => {
    await page.goto("/login");

    await page.getByLabel(/email/i).fill("invalid@windmarhome.com");
    await page.getByLabel(/password/i).fill("wrong-password-123");

    // Submit the form
    await page.getByRole("button", { name: /sign in|log in|submit/i }).click();

    // Should show some error indication — check for common error patterns
    const errorLocator = page.locator(
      '[role="alert"], .error, [data-testid="error"], [data-testid="login-error"]'
    );
    await expect(
      errorLocator.or(page.getByText(/invalid|incorrect|wrong|failed|error/i))
    ).toBeVisible({ timeout: 10000 });
  });

  test("login page has a submit button", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("button", { name: /sign in|log in|submit/i })).toBeVisible();
  });
});
