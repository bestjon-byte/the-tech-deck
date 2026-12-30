// ── 🗣️ What every talking game shares (rules side) ──────────
//
// Each talking game keeps its state in one storage object named after it, and
// REPLACES it with a fresh one every round, so last round's per-player keys vanish.
// Anything players do at the same moment gets a key each ('vote:Sam'), because
// storage is last-write-wins: two people changing one shared list lose one change.
//
// The screen side (hooks, winner screen, clock) is engine/talkBoard.js and
// components/TalkBits.jsx.

import { beginTurns } from './turns'
import { clearAnnouncements } from './announce'

// Get the table ready. playerOrder is the seats; nobody has "a turn".
export function startTalking(storage, playerIds) {
  beginTurns(storage, playerIds)
  storage.set('currentTurn', '')
  clearAnnouncements(storage)
}

export const zeroScores = (playerIds) => Object.fromEntries(playerIds.map((p) => [p, 0]))

// Totals after adding this round's points.
export function addScores(scores, gains) {
  const next = { ...scores }
  for (const [p, n] of Object.entries(gains)) next[p] = (next[p] ?? 0) + n
  return next
}

// Final standings, best first.
export function standings(s) {
  const scores = s?.scores ?? {}
  return Object.keys(scores).sort((a, b) => scores[b] - scores[a])
}

// Every per-player key of one kind, as { name: value }: keysOf(s, 'vote:').
export function keysOf(s, prefix) {
  const out = {}
  for (const [k, v] of Object.entries(s ?? {})) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v
  return out
}

// The bits of a round that carry over to the next one.
export const keep = (s, keys) => Object.fromEntries(keys.map((k) => [k, s[k]]))

// A name for a round that's different every time, even in the next game.
export const newId = (n) => `${n}-${Date.now().toString(36)}`
