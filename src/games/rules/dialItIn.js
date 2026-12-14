// ── 🎯 Dial It In: a talking game ───────────────────────────
//
// Each round one player is the CLUE-GIVER. They see a scale between two
// opposites (Cold ↔ Hot) and a secret target spot on it, and say ONE clue out
// loud that belongs at that spot ("a cup of tea"). Everyone else drags a
// needle on THEIR OWN phone to where they think the target is, and locks it
// in (they can argue out loud, but nobody sees anyone's needle until the
// reveal). Then the target is revealed:
//   bullseye 4 · close 3 · near 2 · miss 0 — and the clue-giver scores the
//   average of everyone's points (so a GOOD clue pays).
// The clue-giver job goes round the table; most points at the end wins.
//
// Everything lives in storage `dial` (a LiveObject), REPLACED every round so
// last round's per-player keys vanish (same trick as Imposter):
//   settings   — { laps }  (how many clues each player gives)
//   host       — whoever started; their phone does the automatic moves
//   scores     — { name: points }, history — [{ round, giver, card, target, clue, points }]
//   used       — card indexes already played (no repeats until they run out)
//   round, total, giver, choices — [cardIndex, cardIndex] the giver picks from
//   card       — the picked card index (null until picked), target (0–100)
//   clue       — the clue, if the giver typed it too
//   phase      — clue → guess → reveal → … → over
//   'g:Name'   — a guesser's locked-in needle (0–100) (per-player key)
//   points     — { name: points } this round (set at reveal)
//
// Every move re-checks the round + phase it was made for.

import { LiveObject } from '../../liveblocks.config'
import { readPlayerOrder, beginTurns } from '../../engine/turns'
import { clearAnnouncements } from '../../engine/announce'
import { DIAL_CARDS } from '../words/dialCards'

export const DEFAULT_DIAL = { laps: 2 }

// How far off (out of 100) each score band reaches.
export const BANDS = [
  { within: 4, points: 4, name: 'Bullseye!' },
  { within: 11, points: 3, name: 'So close!' },
  { within: 18, points: 2, name: 'Not bad' },
]

export function pointsFor(guess, target) {
  const off = Math.abs(guess - target)
  return BANDS.find((b) => off <= b.within)?.points ?? 0
}

// The clue-giver scores the average of the guessers' points (rounded).
export function giverPoints(points) {
  const vals = Object.values(points)
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0
}

// Two different cards the giver hasn't had yet this game.
export function pickChoices(used = [], rnd = Math.random) {
  let pool = DIAL_CARDS.map((_, i) => i).filter((i) => !used.includes(i))
  if (pool.length < 2) pool = DIAL_CARDS.map((_, i) => i)
  const a = pool[Math.floor(rnd() * pool.length)]
  const rest = pool.filter((i) => i !== a)
  return [a, rest[Math.floor(rnd() * rest.length)]]
}

// Keep the target away from the very ends so every band fits on the dial.
export const randomTarget = (rnd = Math.random) => Math.round(6 + rnd() * 88)

export const guessersOf = (d) => (d?.order ?? []).filter((p) => p !== d?.giver)

export function keysOf(d, prefix) {
  const out = {}
  for (const [k, v] of Object.entries(d ?? {})) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v
  return out
}

export function standings(d) {
  const scores = d?.scores ?? {}
  return Object.keys(scores).sort((a, b) => scores[b] - scores[a])
}

// ── Moves (run inside a useMutation) ─────────────────────────

const PERSIST = ['settings', 'host', 'scores', 'history', 'used', 'order', 'total']

export function setupDial({ storage, playerIds, options = {}, host }) {
  const settings = { ...DEFAULT_DIAL, ...options }
  beginTurns(storage, playerIds)
  storage.set('currentTurn', '')
  clearAnnouncements(storage)
  startRound(storage, {
    settings,
    host: host ?? playerIds[0],
    scores: Object.fromEntries(playerIds.map((p) => [p, 0])),
    history: [],
    used: [],
    order: playerIds,
    total: playerIds.length * settings.laps,
  }, 1)
}

function startRound(storage, keep, round) {
  const order = keep.order.length ? keep.order : readPlayerOrder(storage)
  const choices = pickChoices(keep.used)
  storage.set('dial', new LiveObject({
    ...keep,
    round,
    roundId: `${round}-${Date.now().toString(36)}`,
    giver: order[(round - 1) % order.length],
    choices,
    card: null,
    target: randomTarget(),
    clue: '',
    phase: 'clue',
  }))
}

const dial = (storage) => storage.get('dial')
const at = (o, round, phase) => o && o.get('round') === round && o.get('phase') === phase

// The clue-giver picks which of their two cards to use (can switch until they give the clue).
export function pickCard(storage, me, cardIdx, round) {
  const o = dial(storage)
  if (!at(o, round, 'clue') || o.get('giver') !== me || !o.get('choices').includes(cardIdx)) return
  o.set('card', cardIdx)
}

// "I've said my clue" → everyone else can start guessing.
export function giveClue(storage, me, text, round) {
  const o = dial(storage)
  if (!at(o, round, 'clue') || o.get('giver') !== me || o.get('card') == null) return
  o.set('clue', String(text ?? '').trim().slice(0, 40))
  o.set('phase', 'guess')
}

// Lock in (number) or take back (null) my needle.
export function lockGuess(storage, me, value, round) {
  const o = dial(storage)
  if (!at(o, round, 'guess') || o.get('giver') === me || !o.get('order').includes(me)) return
  if (value == null) o.delete(`g:${me}`)
  else o.set(`g:${me}`, Math.max(0, Math.min(100, Math.round(Number(value) || 0))))
}

// Everyone's locked in (or the host says go) → reveal + score.
export function reveal(storage, round) {
  const o = dial(storage)
  if (!at(o, round, 'guess')) return
  const snap = o.toJSON()
  const guesses = keysOf(snap, 'g:')
  if (Object.keys(guesses).length === 0) return
  const points = {}
  for (const [p, g] of Object.entries(guesses)) points[p] = pointsFor(g, snap.target)
  points[snap.giver] = giverPoints(points)
  const scores = { ...snap.scores }
  for (const [p, n] of Object.entries(points)) scores[p] = (scores[p] ?? 0) + n
  o.set('points', points)
  o.set('scores', scores)
  o.set('history', [...snap.history, {
    round, giver: snap.giver, card: snap.card, target: snap.target, clue: snap.clue, points,
  }])
  o.set('used', [...snap.used, snap.card])
  o.set('phase', 'reveal')
}

// The clue-giver's phone has vanished → skip their turn (no points).
export function skipGiver(storage, round) {
  const o = dial(storage)
  if (!o || o.get('round') !== round || !['clue', 'guess'].includes(o.get('phase'))) return
  advance(storage, o)
}

export function nextRound(storage, round) {
  const o = dial(storage)
  if (!at(o, round, 'reveal')) return
  advance(storage, o)
}

function advance(storage, o) {
  const snap = o.toJSON()
  if (snap.round >= snap.total) {
    o.set('phase', 'over')
    return
  }
  const keep = Object.fromEntries(PERSIST.map((k) => [k, snap[k]]))
  startRound(storage, keep, snap.round + 1)
}
