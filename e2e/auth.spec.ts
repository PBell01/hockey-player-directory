import { test, expect, credentialsFor } from './fixtures/auth'

const nav = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: 'Main' })

test.describe('Staff authentication', () => {
  test('E2E-01 valid credentials sign in and show a live session', async ({ page }) => {
    const { email, password } = credentialsFor('scout')

    await page.goto('/login')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page).not.toHaveURL(/\/login/)
    await expect(nav(page).getByRole('button', { name: 'Sign out' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Login' })).toHaveCount(0)
  })

  test('E2E-02 wrong password shows an error and creates no session', async ({ page }) => {
    const { email } = credentialsFor('scout')

    await page.goto('/login')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('definitely-wrong-password')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
    await expect(nav(page).getByRole('link', { name: 'Login' })).toBeVisible()

    // Still no session: the protected screen shows the sign-in prompt.
    await page.goto('/scouting')
    await expect(page.getByText('Please sign in to view scouting events.')).toBeVisible()
  })

  test('E2E-03 signed-out visitor gets no scouting data', async ({ page }) => {
    await page.goto('/scouting')

    await expect(page.getByText('Please sign in to view scouting events.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Scouting events' })).toHaveCount(0)
  })

  test('E2E-04 scouting role sees available events', async ({
    scoutPage,
  }) => {
    await scoutPage.goto('/scouting')

    await expect(scoutPage.getByRole('heading', { name: 'Scouting events' })).toBeVisible()
    await expect(scoutPage.getByRole('listitem').first()).toBeVisible()
    await expect(
      scoutPage.getByText('Please sign in to view scouting events.'),
    ).toHaveCount(0)
  })

  test('E2E-04 medical role sees no scouting event details', async ({
    medicalPage,
  }) => {
    await medicalPage.goto('/scouting')

    await expect(medicalPage.getByRole('listitem')).toHaveCount(0)
    await expect(
      medicalPage.getByText(/Alex Mercer|Buffalo Sabres|Goal/),
    ).toHaveCount(0)
  })

  test('sign-out ends the session and returns to login', async ({ scoutPage }) => {
    await nav(scoutPage).getByRole('button', { name: 'Sign out' }).click()

    await expect(scoutPage).toHaveURL(/\/login/)
    await expect(nav(scoutPage).getByRole('link', { name: 'Login' })).toBeVisible()

    await scoutPage.goto('/scouting')
    await expect(
      scoutPage.getByText('Please sign in to view scouting events.'),
    ).toBeVisible()
  })
})