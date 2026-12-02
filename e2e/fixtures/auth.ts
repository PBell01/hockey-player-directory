import { test as base, expect, type Page } from '@playwright/test'

export type StaffRole = 'scout' | 'medical'

// Same variable names the Sprint 4 role tests use. Values are never committed.
const CREDENTIALS: Record<StaffRole, { email: string; password: string }> = {
  scout: {
    email: 'TEST_ASSISTANT_SCOUT_EMAIL',
    password: 'TEST_ASSISTANT_SCOUT_PASSWORD',
  },
  medical: {
    email: 'TEST_MEDICAL_EMAIL',
    password: 'TEST_MEDICAL_PASSWORD',
  },
}

export function credentialsFor(role: StaffRole) {
  const names = CREDENTIALS[role]
  const email = process.env[names.email]
  const password = process.env[names.password]
  if (!email || !password) {
    // Fail loudly. A silent skip would let a missing secret pass in CI.
    throw new Error(`Set ${names.email} and ${names.password} before running E2E tests.`)
  }
  return { email, password }
}

export async function loginAs(page: Page, role: StaffRole) {
  const { email, password } = credentialsFor(role)
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  // The nav shows Sign out once a session exists.
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(page).not.toHaveURL(/\/login/)
}

type StaffFixtures = {
  scoutPage: Page
  medicalPage: Page
}

export const test = base.extend<StaffFixtures>({
  scoutPage: async ({ page }, use) => {
    await loginAs(page, 'scout')
    await use(page)
  },
  medicalPage: async ({ page }, use) => {
    await loginAs(page, 'medical')
    await use(page)
  },
})

export { expect }