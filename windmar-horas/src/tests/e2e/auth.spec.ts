import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: /iniciar sesión/i })).toBeVisible()
    await expect(page.getByLabel(/email/i)).toBeVisible()
    await expect(page.getByLabel(/contraseña/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /iniciar sesión/i })).toBeVisible()
  })

  test('shows error on invalid credentials', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel(/email/i).fill('wrong@test.com')
    await page.getByLabel(/contraseña/i).fill('wrongpassword')
    await page.getByRole('button', { name: /iniciar sesión/i }).click()
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 5000 })
  })

  test('unauthenticated user redirected to login from /horas', async ({ page }) => {
    await page.goto('/horas')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user redirected to login from /ventas', async ({ page }) => {
    await page.goto('/ventas')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user redirected to login from /asalariados', async ({ page }) => {
    await page.goto('/asalariados')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user redirected to login from /canales/mall', async ({ page }) => {
    await page.goto('/canales/mall')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user redirected to login from /canales/cambaceo', async ({ page }) => {
    await page.goto('/canales/cambaceo')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user redirected to login from /promotores', async ({ page }) => {
    await page.goto('/promotores')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user redirected to login from /bingo', async ({ page }) => {
    await page.goto('/bingo')
    await expect(page).toHaveURL(/\/login/)
  })

  test('login page has password field of type password', async ({ page }) => {
    await page.goto('/login')
    const passwordField = page.getByLabel(/contraseña/i)
    await expect(passwordField).toHaveAttribute('type', 'password')
  })

  test('login page email field accepts email input', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel(/email/i).fill('test@windmar.com')
    await expect(page.getByLabel(/email/i)).toHaveValue('test@windmar.com')
  })
})
