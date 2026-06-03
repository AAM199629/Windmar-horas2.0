import { test, expect } from '@playwright/test'

test.describe('/canales/mall', () => {
  test.skip('loads mall dashboard with 4 sections', async ({ page }) => {
    await page.goto('/canales/mall')
    await expect(page.getByText(/ventas por ubicación/i)).toBeVisible({ timeout: 15000 })
    await expect(page.getByText(/detalle mensual/i)).toBeVisible()
    await expect(page.getByText(/ventas por pipeline/i)).toBeVisible()
    await expect(page.getByText(/leads por ubicación/i)).toBeVisible()
  })

  test.skip('clicking a location bar opens deal modal', async ({ page }) => {
    await page.goto('/canales/mall')
    await page.waitForSelector('[data-testid="location-bar"]', { timeout: 15000 })
    await page.locator('[data-testid="location-bar"]').first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText(/deals/i)).toBeVisible()
  })

  test.skip('deal modal can be closed', async ({ page }) => {
    await page.goto('/canales/mall')
    await page.waitForSelector('[data-testid="location-bar"]', { timeout: 15000 })
    await page.locator('[data-testid="location-bar"]').first().click()
    await page.getByRole('button', { name: /close|cerrar|×/i }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
  })

  test.skip('month selector changes displayed data', async ({ page }) => {
    await page.goto('/canales/mall')
    const monthSelect = page.locator('select[name="month"], [data-testid="month-select"]').first()
    await monthSelect.selectOption({ index: 1 })
    await page.waitForTimeout(500)
    // Page should still show location data after month change
    await expect(page.getByText(/ventas por ubicación/i)).toBeVisible()
  })

  test.skip('export button triggers download', async ({ page }) => {
    await page.goto('/canales/mall')
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /exportar|export/i }).click(),
    ])
    expect(download.suggestedFilename()).toMatch(/\.xlsx$|\.csv$/)
  })

  test.skip('Home Depot locations appear in the chart', async ({ page }) => {
    await page.goto('/canales/mall')
    await page.waitForSelector('[data-testid="location-bar"]', { timeout: 15000 })
    // At least one HD location should appear
    const locationLabels = page.locator('[data-testid="location-label"]')
    const count = await locationLabels.count()
    expect(count).toBeGreaterThan(0)
  })
})
