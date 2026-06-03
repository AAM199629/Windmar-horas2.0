import { test, expect } from '@playwright/test'

// Navigation tests require a valid session — all are marked skip
// until an auth fixture is wired up.
test.describe('Navigation', () => {
  test.skip('Navbar has all required links', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: /análisis de horas/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /ventas/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /asalariados/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /promotores/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /bingo/i })).toBeVisible()
  })

  test.skip('Canales dropdown expands to show sub-links', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /canales/i }).click()
    await expect(page.getByRole('link', { name: /cambaceo/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /mall/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /independiente/i })).toBeVisible()
  })

  test.skip('active nav link is visually highlighted', async ({ page }) => {
    await page.goto('/horas')
    const activeLink = page.getByRole('link', { name: /análisis de horas/i })
    // Check that it has an active class (Tailwind active state)
    const classAttr = await activeLink.getAttribute('class')
    expect(classAttr).toMatch(/active|font-bold|text-white|bg-/)
  })

  test.skip('clicking brand logo navigates to root', async ({ page }) => {
    await page.goto('/horas')
    await page.locator('a[href="/"]').first().click()
    await expect(page).toHaveURL('/')
  })

  test.skip('logout button logs user out and redirects to login', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /logout|cerrar sesión/i }).click()
    await expect(page).toHaveURL(/\/login/)
  })
})
