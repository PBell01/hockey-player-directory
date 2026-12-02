import { test, expect } from './fixtures/auth'

test.describe('Staff in-season workflows', () => {
  test('E2E-05 scouting staff can review a specific scouting event', async ({ scoutPage }) => {
    // Arrange: scoutPage is already authenticated by the shared fixture.

    // Act: open event review and narrow to the seeded Alex Mercer goal.
    await scoutPage.goto('/scouting/events')
    const playerFilter = scoutPage.getByLabel('Player').nth(1)
    const gameFilter = scoutPage.getByLabel('Game').nth(1)
    const eventTypeFilter = scoutPage.getByLabel('Event type').nth(1)

    await expect(
      playerFilter.getByRole('option', { name: 'Alex Mercer' }),
    ).toBeAttached()
    await expect(
      gameFilter.getByRole('option', {
        name: '2026-01-15 · vs Buffalo Sabres',
      }),
    ).toBeAttached()
    await playerFilter.selectOption({ label: 'Alex Mercer' })
    await gameFilter.selectOption({ label: '2026-01-15 · vs Buffalo Sabres' })
    await eventTypeFilter.fill('goal')

    // Assert: filtering shows only the matching event with its game context.
    await expect(
      scoutPage.getByRole('heading', { name: 'Scouting events' }),
    ).toBeVisible()
    await expect(
      scoutPage.getByText('No events match these filters.'),
    ).toHaveCount(0)
    const results = scoutPage.getByRole('listitem')
    await expect(results).toHaveCount(1)
    await expect(results.first()).toContainText('Goal')
    await expect(results.first()).toContainText('Alex Mercer')
    await expect(results.first()).toContainText(
      '2026-01-15 · vs Buffalo Sabres',
    )
  })
})
