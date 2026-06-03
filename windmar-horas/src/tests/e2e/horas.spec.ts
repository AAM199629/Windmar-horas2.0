import { test, expect } from '@playwright/test'

test.describe('/horas page', () => {
  test.skip('shows KPI cards', async ({ page }) => {
    // Requires auth + data
    await page.goto('/horas')
    await expect(page.getByText(/empleados/i)).toBeVisible()
    await expect(page.getByText(/horas sin aco/i)).toBeVisible()
    await expect(page.getByText(/horas con aco/i)).toBeVisible()
  })

  test.skip('date range filter updates data', async ({ page }) => {
    await page.goto('/horas')
    const fromInput = page.locator('input[type="date"]').first()
    await fromInput.fill('2026-05-01')
    await page.waitForResponse('**/api/stip/shifts**')
    await expect(page.locator('[data-testid="employee-card"]').first()).toBeVisible()
  })

  test.skip('employee card expands on click', async ({ page }) => {
    await page.goto('/horas')
    await page.locator('[data-testid="employee-card"]').first().click()
    await expect(page.locator('[data-testid="shift-table"]')).toBeVisible()
  })

  test.skip('viewer cannot see nomina section', async ({ page }) => {
    // Would need viewer auth fixture
    await page.goto('/horas')
    await expect(page.getByText(/nómina/i)).not.toBeVisible()
  })

  test.skip('upload CSV button is visible to admin', async ({ page }) => {
    await page.goto('/horas')
    await expect(page.getByRole('button', { name: /subir csv|upload/i })).toBeVisible()
  })

  test.skip('channel filter tabs change displayed employees', async ({ page }) => {
    await page.goto('/horas')
    await page.getByRole('tab', { name: /cambaceo/i }).click()
    // Only cambaceo employees should be visible
    const cards = page.locator('[data-testid="employee-card"]')
    await expect(cards.first()).toBeVisible()
  })

  test.skip('hours threshold badge shows correct state', async ({ page }) => {
    await page.goto('/horas')
    // Employees below threshold should show warning badge
    await expect(page.locator('[data-testid="threshold-badge"]').first()).toBeVisible()
  })

  test.skip('nomina save button is visible to admin', async ({ page }) => {
    await page.goto('/horas')
    await expect(page.getByRole('button', { name: /guardar nómina|save/i })).toBeVisible()
  })
})
