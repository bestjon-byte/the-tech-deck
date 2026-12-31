// ── 🧑‍🤝‍🧑 Who's here? ──────────────────────────────────────
// Everyone in the room, by name. Never count `useOthers()` yourself: the 📺 TV is
// in there too, and a phone that's just reconnected can be in there twice.
import { useOthers } from '../liveblocks.config'

export const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

// The names on everybody else's phones, once each.
export function namesOf(others, me) {
  const names = new Set(others.map((o) => o.presence.playerId).filter(Boolean))
  names.delete(me)
  return [...names]
}

// The names of everyone connected right now (a Set, me included).
export function useOnline(me) {
  return new Set([me, ...namesOf(useOthers(), me)])
}

// Why this game can't start with `n` players, or null if it can. The lobby and
// Play Again both ask this, so neither can start a game that doesn't work.
export function seatProblem(game, n) {
  const { minPlayers = 2, maxPlayers } = game
  if (n < minPlayers) return `${game.name} needs at least ${minPlayers} players. Get more phones in the room${game.bots ? ', or add a 🤖' : ''}!`
  if (n > maxPlayers) return `${game.name} is for up to ${maxPlayers} players, and there are ${n} here`
  return null
}
