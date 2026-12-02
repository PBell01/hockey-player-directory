import { test, expect } from './fixtures/auth'

test.describe('Staff in-season workflows', () => {
  test('scouting staff can review game events', async ({ scoutPage }) => {
    // Arrange: scoutPage is already authenticated by the shared fixture.

    // Act: open the scouting events screen used during game review.
    await scoutPage.goto('/scouting')

    // Assert: the screen contains at least one event staff can review.
    await expect(
      scoutPage.getByRole('heading', { name: 'Scouting events' }),
    ).toBeVisible()
    await expect(
      scoutPage.getByText('No scouting events visible for your account.'),
    ).toHaveCount(0)
    await expect(scoutPage.getByRole('listitem').first()).toBeVisible()
  })
})