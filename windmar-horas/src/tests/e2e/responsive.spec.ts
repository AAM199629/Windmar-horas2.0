import { test, expect, devices } from '@playwright/test'

test.describe('Responsive layout', () => {
  test('login page is usable on mobile', async ({ browser }) => {
    const context = await browser.newContext({ ...devices['iPhone 13'] })
    const page = await context.newPage()
    await page.goto('/login')
    await expect(page.getByRole('button', { name: /iniciar sesión/i })).toBeVisible()
    await context.close()
  })

  test('login page email input is visible on mobile', async ({ browser }) => {
    const context = await browser.newContext({ ...devices['iPhone 13'] })
    const page = await context.newPage()
    await page.goto('/login')
    await expect(page.getByLabel(/email/i)).toBeVisible()
    await context.close()
  })

  test('login page renders without horizontal overflow on mobile', async ({ browser }) => {
    const context = await browser.newContext({ ...devices['iPhone 13'] })
    const page = await context.newPage()
    await page.goto('/login')
    // Measure page width vs viewport
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    const viewportWidth = page.viewportSize()?.width ?? 390
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 5) // allow 5px tolerance
    await context.close()
  })

  test.skip('tables have horizontal scroll on mobile', async ({ browser }) => {
    const context = await browser.newContext({ ...devices['Pixel 5'] })
    const page = await context.newPage()
    await page.goto('/canales/mall')
    const tableWrapper = page.locator('.overflow-x-auto').first()
    await expect(tableWrapper).toBeVisible()
    await context.close()
  })

  test.skip('KPI cards stack vertically on mobile', async ({ browser }) => {
    const context = await browser.newContext({ ...devices['Pixel 5'] })
    const page = await context.newPage()
    await page.goto('/horas')
    const cards = page.locator('[data-testid="kpi-card"]')
    const firstCard = cards.first()
    const secondCard = cards.nth(1)
    const firstBox = await firstCard.boundingBox()
    const secondBox = await secondCard.boundingBox()
    if (firstBox && secondBox) {
      // On mobile, cards should stack — second card's top > first card's bottom
      expect(secondBox.y).toBeGreaterThan(firstBox.y + firstBox.height - 10)
    }
    await context.close()
  })

  test.skip('navbar collapses to hamburger on mobile', async ({ browser }) => {
    const context = await browser.newContext({ ...devices['Pixel 5'] })
    const page = await context.newPage()
    await page.goto('/')
    // Desktop nav links should not be visible; hamburger menu should be
    const hamburger = page.locator('[data-testid="hamburger-menu"], button[aria-label*="menu"]').first()
    await expect(hamburger).toBeVisible()
    await context.close()
  })
})
