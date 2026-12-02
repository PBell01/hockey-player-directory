// Front desk for one player read: parse the id, decide CSRF, call the service,
// map the answer. No database access and no roster rules live here.

import { createServerFn } from '@tanstack/react-start'

type PlayerRosterView = {
  playerId: string
  name: string
  number: number | null
  position: string | null
  team: string | null
  notes?: string | null
}

export type PlayerRosterResponse =
  | { ok: true; player: PlayerRosterView }
  | { ok: false; error: string }

export const getPlayerRoster = createServerFn({ method: 'GET' })
  .validator((input: { playerId: unknown }) => input)
  .handler(async ({ data }): Promise<PlayerRosterResponse> => {
    const { readPlayerRoster: readOnServer } = await import('./getPlayerRoster.server')
    return readOnServer(data.playerId)
  })