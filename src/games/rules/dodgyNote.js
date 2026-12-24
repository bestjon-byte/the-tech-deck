// ── ✂️ Dodgy Note: a talking game of word magnets ───────────
//
// Our own game in the "make a sentence out of magnets" genre. Everyone gets
// the same message to get across ("Tell someone you've blocked the toilet") and their own fridge door of 60
// word magnets, and says it as best they can. The notes go up one at a
// time with no names on, someone reads each one out, then everyone secretly
// votes for their favourite (not their own). 1 vote = 1 point.
//
// Everything lives in storage `note` (a LiveObject), REPLACED every round so
// last round's per-player keys vanish (same trick as Imposter):
//   settings — { deck: innocent|innuendo, rounds, timer (secs, 0 = none), words: fresh|shrink }
//   host, order, total, scores { name: pts }, used — prompt indexes played
//   round, roundId, prompt — index into the deck's prompts
//   phase    — write → show → vote → result → … → over
//   'tray:Name' — 60 magnets (strings). The SLOT decides the kind of word (see
//                 LAYOUT), so a used magnet is replaced by the same kind, in the
//                 same place. null = gone for good ("shrink" games)
//   'note:Name' — { ids: [slots], words: [strings] } — the finished note
//   'swap:Name' — true once they've swapped their juicy words this game
//   reel     — names in the (shuffled) order the notes are shown; `upto` = which one
//   'vote:Name' — whose note they voted for
//   gains    — { name: points } this round (set at the result)
//
// Every move re-checks the round + phase it was made for.

import { LiveObject } from '../../liveblocks.config'
import { beginTurns } from '../../engine/turns'
import { clearAnnouncements } from '../../engine/announce'
import { CORE, EXTRA, deckOf } from '../words/noteWords'

export const DEFAULT_NOTE = { deck: 'innocent', rounds: 5, timer: 120, words: 'fresh' }
export const MAX_WORDS = 14 // magnets in one note

// How many of each kind on every fridge, in the order they're laid out.
export const LAYOUT = [
  { kind: 'who', n: 6 },
  { kind: 'things', n: 14 },
  { kind: 'doing', n: 10 },
  { kind: 'desc', n: 8 },
  { kind: 'core', n: CORE.length },
  { kind: 'extra', n: 6 },
]
export const KIND_OF_SLOT = LAYOUT.flatMap(({ kind, n }) => Array(n).fill(kind))
export const TRAY = KIND_OF_SLOT.length
export const isJuicy = (slot) => !['core', 'extra'].includes(KIND_OF_SLOT[slot])

export function shuffled(list, rnd = Math.random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Put new magnets in the given slots — never one that's already on this fridge
// (or `avoid`: the ones just taken off it).
export function refill(tray, slots, deckId, avoid = []) {
  const deck = { ...deckOf(deckId), extra: EXTRA }
  const next = [...tray]
  const have = new Set([...tray, ...avoid])
  const coreStart = KIND_OF_SLOT.indexOf('core')
  for (const { kind } of LAYOUT) {
    const mine = slots.filter((i) => KIND_OF_SLOT[i] === kind)
    if (kind === 'core') {
      for (const i of mine) next[i] = CORE[i - coreStart]
      continue
    }
    const pool = shuffled(deck[kind].filter((w) => !have.has(w)))
    mine.forEach((i, k) => { if (pool[k]) { next[i] = pool[k]; have.add(pool[k]) } })
  }
  return next
}
const everySlot = KIND_OF_SLOT.map((_, i) => i)
export const newTray = (deckId) => refill(Array(TRAY).fill(null), everySlot, deckId)

// Does this magnet snap onto the one before it? (-ing, -s, ! and ?)
export const snapsOn = (word) => /^[-!?]/.test(word)
export const face = (word) => word.replace(/^-(?=.)/, '')

// The note as plain text: lick + -ing → "licking", squeeze + -ing → "squeezing".
export function noteText(words) {
  let out = ''
  for (const w of words) {
    const f = face(w)
    if (!out) out = f
    else if (!snapsOn(w)) out += ` ${f}`
    else out = (/^[eiy]/.test(f) && /[^e]e$/.test(out) ? out.slice(0, -1) : out) + f
  }
  return out
}

export function keysOf(s, prefix) {
  const out = {}
  for (const [k, v] of Object.entries(s ?? {})) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v
  return out
}
export function standings(s) {
  const scores = s?.scores ?? {}
  return Object.keys(scores).sort((a, b) => scores[b] - scores[a])
}
// Who can vote: anybody with at least one note to choose that isn't their own.
export const votersOf = (s) => (s?.order ?? []).filter((p) => (s.reel ?? []).some((a) => a !== p))
// Who reads the note out loud (round the table — it says nothing about who wrote it).
export const readerOf = (s) => s.order[(s.round - 1 + (s.upto ?? 0)) % s.order.length]

// ── Moves (run inside a useMutation) ─────────────────────────
const PERSIST = ['settings', 'host', 'order', 'total', 'scores', 'used']

export function setupNote({ storage, playerIds, options = {}, host }) {
  const settings = { ...DEFAULT_NOTE, ...options }
  beginTurns(storage, playerIds)
  storage.set('currentTurn', '')
  clearAnnouncements(storage)
  startRound(storage, {
    settings,
    host: host ?? playerIds[0],
    order: playerIds,
    total: settings.rounds,
    scores: Object.fromEntries(playerIds.map((p) => [p, 0])),
    used: [],
    ...Object.fromEntries(playerIds.map((p) => [`tray:${p}`, newTray(settings.deck)])),
  }, 1)
}

function startRound(storage, keep, round) {
  const all = deckOf(keep.settings.deck).prompts.map((_, i) => i)
  const left = all.filter((i) => !keep.used.includes(i))
  const pool = left.length ? left : all
  const prompt = pool[Math.floor(Math.random() * pool.length)]
  storage.set('note', new LiveObject({
    ...keep,
    used: [...keep.used, prompt],
    round,
    roundId: `${round}-${Date.now().toString(36)}`,
    prompt,
    phase: 'write',
    reel: [],
    upto: 0,
  }))
}

const note = (storage) => storage.get('note')
const at = (o, round, phase) => o && o.get('round') === round && o.get('phase') === phase

// Stick my note up. An empty one is a pass.
export function submitNote(storage, me, ids, round) {
  const o = note(storage)
  if (!at(o, round, 'write') || !o.get('order').includes(me)) return
  const tray = o.get(`tray:${me}`)
  const good = [...new Set(ids)].filter((i) => tray[i] != null).slice(0, MAX_WORDS)
  o.set(`note:${me}`, { ids: good, words: good.map((i) => tray[i]) })
}

export function takeBackNote(storage, me, round) {
  const o = note(storage)
  if (at(o, round, 'write')) o.delete(`note:${me}`)
}

// Once a game: swap every juicy word for new ones (the little words stay).
export function swapTray(storage, me, round) {
  const o = note(storage)
  if (!at(o, round, 'write') || o.get(`swap:${me}`) || o.get(`note:${me}`) || !o.get('order').includes(me)) return
  const tray = o.get(`tray:${me}`)
  const slots = everySlot.filter((i) => isJuicy(i) && tray[i] != null)
  o.set(`tray:${me}`, refill(tray, slots, o.get('settings').deck))
  o.set(`swap:${me}`, true)
}

// Everyone's in (or the host says go) → shuffle the notes and start the show.
export function startShow(storage, round) {
  const o = note(storage)
  if (!at(o, round, 'write')) return
  const notes = keysOf(o.toJSON(), 'note:')
  const reel = shuffled(Object.keys(notes).filter((p) => notes[p].words.length))
  o.set('reel', reel)
  o.set('upto', 0)
  if (reel.length) o.set('phase', 'show')
  else { o.set('gains', {}); o.set('phase', 'result') }
}

// Next note, please. `from` = the one on screen when you tapped (double taps are harmless).
export function showNext(storage, round, from) {
  const o = note(storage)
  if (!at(o, round, 'show') || o.get('upto') !== from) return
  if (from + 1 < o.get('reel').length) o.set('upto', from + 1)
  else o.set('phase', 'vote')
}

export function castVote(storage, me, author, round) {
  const o = note(storage)
  if (!at(o, round, 'vote') || author === me || !o.get('reel').includes(author) || !o.get('order').includes(me)) return
  o.set(`vote:${me}`, author)
}

export function countVotes(storage, round) {
  const o = note(storage)
  if (!at(o, round, 'vote')) return
  const snap = o.toJSON()
  const gains = {}
  for (const author of Object.values(keysOf(snap, 'vote:'))) gains[author] = (gains[author] ?? 0) + 1
  const scores = { ...snap.scores }
  for (const [p, n] of Object.entries(gains)) scores[p] = (scores[p] ?? 0) + n
  o.set('gains', gains)
  o.set('scores', scores)
  o.set('phase', 'result')
}

export function nextRound(storage, round) {
  const o = note(storage)
  if (!at(o, round, 'result')) return
  const s = o.toJSON()
  if (s.round >= s.total) { o.set('phase', 'over'); return }
  const keep = Object.fromEntries(PERSIST.map((k) => [k, s[k]]))
  for (const p of s.order) {
    const tray = s[`tray:${p}`]
    const ids = s[`note:${p}`]?.ids ?? []
    const bare = tray.map((w, i) => (ids.includes(i) ? null : w))
    keep[`tray:${p}`] = s.settings.words === 'shrink' ? bare : refill(bare, ids, s.settings.deck, ids.map((i) => tray[i]))
    if (s[`swap:${p}`]) keep[`swap:${p}`] = true
  }
  startRound(storage, keep, s.round + 1)
}
