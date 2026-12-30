// ── 🖍️ Scribble Whispers: a talking game ────────────────────
//
// Draw-and-guess telephone. Everyone starts a CHAIN by writing something
// silly ("A cat driving a bus"). Then the chains move one phone along:
//   step 1 — DRAW the words you were handed (no letters!)
//   step 2 — GUESS what the drawing you were handed is, in words
//   step 3 — draw that … and so on, until the chain has gone round.
// Nobody ever sees more than the one page before theirs, so it drifts.
// Then the big SHOW: each chain is revealed page by page on everyone's phone
// while its owner reads it out ("…and somehow it became Grandma's bottom").
// Scoring:
//   😂🤩❤️ react to ANY page you like, one each per page (not your own): +1 to its maker
//   🔊 the laugh-o-meter: one phone's microphone hears how loud the room gets on
//      each page. Loudest page of every chain +5, second loudest +2
//   ⭐ a chain that comes back with the SAME words it started with: +3 to everyone on it
//
// Steps: an odd number of players goes all the way round (ending on a guess);
// an even number stops one short so every chain still ends on a guess.
//
// Everything lives in storage `scribble` (a LiveObject), REPLACED every round:
//   settings   — { timer: 'off' | 'quick' | 'chill', rounds }
//   host, order, scores { name: points }, history [{ round, reacts, laughs, perfect }], total
//   round, roundId, chain — this round's seating (shuffled), steps, step
//   phase      — play → show → scores → … → over
//   'e:B:S'    — chain B's page S: a NESTED LiveObject { by, text } or
//                { by, ink } (+ skipped: true if time ran out — or auto: true
//                for a 🎲 random starting idea). Nested so a
//                round full of drawings never hits Liveblocks' 128 kB limit
//                for one LiveObject.
//   show       — { book, upto } how far the show has got
//   'react:Voter:B:S' — Voter's reaction ('lol' | 'wow' | 'love') to chain B's page S
//   mic        — whose phone is the laugh-o-meter,  'noise:B:S' — loudest it got (0–100)
//   roundPts, perfect, tally { name: { reacts, laughs, perfect } }, loudest — set
//                when the round's scores are added up
//
// Every move re-checks the round + phase (+ step) it was made for.

import { LiveObject } from '../../liveblocks.config'
import { beginTurns } from '../../engine/turns'
import { clearAnnouncements } from '../../engine/announce'
import { suggestions } from '../words/scribblePrompts'

export const DEFAULT_SCRIBBLE = { timer: 'quick', rounds: 1 }

// Seconds for each kind of step (null = no clock).
export const TIMERS = {
  off: null,
  quick: { write: 60, draw: 60, guess: 40 },
  chill: { write: 90, draw: 100, guess: 60 },
}
export const MAX_TEXT = 60
export const REACTIONS = [{ id: 'lol', emoji: '😂' }, { id: 'wow', emoji: '🤩' }, { id: 'love', emoji: '❤️' }]
export const POINTS = { react: 1, laughs: [5, 2], perfect: 3 }
export const MIN_NOISE = 30 // just reading a page out loud gets about 25, a chuckle 50, a roar 70+
export const MAX_INK = 40000 // characters of stroke data (~6k points) — plenty

export const stepsFor = (n) => (n % 2 ? n : n - 1)
export const kindOf = (step) => (step === 0 ? 'write' : step % 2 ? 'draw' : 'guess')
// Who works on chain `book` at `step`: the chain moves one seat along each step.
export const workerOf = (chain, book, step) => chain[(book + step) % chain.length]
// Which chain `me` works on at `step`.
export const bookOf = (chain, me, step) => {
  const i = chain.indexOf(me)
  return i < 0 ? -1 : (i - step + chain.length * 2) % chain.length
}

// A drawing: "colour,width,x,y,x,y…;…" (whole numbers on a 300×300 grid).
export function encodeInk(strokes) {
  return strokes.map((s) => [s.c, s.w, ...s.pts].join(',')).join(';')
}
export function decodeInk(ink) {
  if (!ink) return []
  return ink.split(';').map((part) => {
    const [c, w, ...pts] = part.split(',').map(Number)
    return { c, w, pts }
  }).filter((s) => s.pts.length >= 2 && s.pts.length % 2 === 0)
}

export const entryOf = (s, book, step) => s?.[`e:${book}:${step}`] ?? null
export const pagesOf = (s, book) => Array.from({ length: s?.steps ?? 0 }, (_, i) => entryOf(s, book, i))
export const doneThisStep = (s) => {
  const out = {}
  for (let b = 0; b < (s?.chain?.length ?? 0); b++) if (entryOf(s, b, s.step)) out[workerOf(s.chain, b, s.step)] = true
  return out
}

export function keysOf(s, prefix) {
  const out = {}
  for (const [k, v] of Object.entries(s ?? {})) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v
  return out
}
// Reactions to one page: { voter: 'lol' | 'wow' | 'love' }
export function reactsFor(s, book, step) {
  const out = {}
  const end = `:${book}:${step}`
  for (const [k, v] of Object.entries(keysOf(s, 'react:'))) if (k.endsWith(end)) out[k.slice(0, -end.length)] = v
  return out
}
// …counted up: [{ emoji, n }]
export function reactCounts(s, book, step) {
  const all = Object.values(reactsFor(s, book, step))
  return REACTIONS.map(({ id, emoji }) => ({ emoji, n: all.filter((x) => x === id).length })).filter((r) => r.n > 0)
}
// The pages of a chain that got the biggest laughs, loudest first: [{ step, by, level }]
export function loudestPages(s, book) {
  return pagesOf(s, book)
    .map((p, step) => ({ step, by: p?.by, level: s[`noise:${book}:${step}`] ?? 0, ok: p && !p.skipped && !p.auto }))
    .filter((p) => p.ok && p.level >= MIN_NOISE)
    .sort((a, b) => b.level - a.level)
}

// "A Cat, driving the BUS!" ≈ "cat drive a bus" → same chain?
const SMALL = new Set(['a', 'an', 'the', 'some', 'of', 'in', 'on', 'with', 'at', 'is', 'and'])
export function sameWords(a, b) {
  const norm = (t) => String(t ?? '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
    .filter((w) => w && !SMALL.has(w))
    .map((w) => w.replace(/(ing|es|s)$/, '').replace(/e$/, ''))
    .join(' ')
  const x = norm(a)
  return x.length > 0 && x === norm(b)
}

export function standings(s) {
  const scores = s?.scores ?? {}
  return Object.keys(scores).sort((a, b) => scores[b] - scores[a])
}

const shuffle = (a, rnd = Math.random) => {
  const out = [...a]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// A new passing order that never matches last time's. A plain shuffle isn't
// enough: with 3 players there are only 2 ways round, so half the time you'd
// pass to the same person again. We try a bunch and keep the one with the
// fewest "Sam → Kate" passes repeated, starting the show with someone new.
// (4 players may repeat ONE pass: with none, only 2 loops would ever come up.)
export function freshChain(players, last = [], rnd = Math.random) {
  const passes = (c) => c.map((p, i) => `${p}>${c[(i + 1) % c.length]}`)
  const old = new Set(passes(last))
  const okPasses = players.length === 4 ? 1 : 0
  let best = null, bestScore = Infinity
  for (let i = 0; i < 200 && bestScore > 0; i++) {
    const c = shuffle(players, rnd)
    const score = Math.max(0, passes(c).filter((p) => old.has(p)).length - okPasses) * 2 + (c[0] === last[0] ? 1 : 0)
    if (score < bestScore) { best = c; bestScore = score }
  }
  return best
}

// ── Moves (run inside a useMutation) ─────────────────────────

const PERSIST = ['settings', 'host', 'scores', 'history', 'order', 'total']

export function setupScribble({ storage, playerIds, options = {}, host }) {
  const settings = { ...DEFAULT_SCRIBBLE, ...options }
  beginTurns(storage, playerIds)
  storage.set('currentTurn', '')
  clearAnnouncements(storage)
  startRound(storage, {
    settings,
    host: host ?? playerIds[0],
    scores: Object.fromEntries(playerIds.map((p) => [p, 0])),
    history: [],
    order: playerIds,
    total: settings.rounds,
  }, 1)
}

function startRound(storage, keep, round) {
  const chain = freshChain(keep.order, storage.get('scribble')?.get('chain')) // last round's (or last game's) is still there
  storage.set('scribble', new LiveObject({
    ...keep,
    round,
    roundId: `${round}-${Date.now().toString(36)}`,
    chain,
    steps: stepsFor(chain.length),
    step: 0,
    phase: 'play',
    show: { book: 0, upto: 0 },
  }))
}

const scrib = (storage) => storage.get('scribble')
const at = (o, round, phase) => o && o.get('round') === round && o.get('phase') === phase

const cleanText = (t) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT)
const cleanInk = (ink) => (typeof ink === 'string' && ink.length <= MAX_INK && /^[0-9,;]*$/.test(ink) ? ink : null)

// Hand in my page for this step (words or a drawing). One go — no take-backs.
export function submitPage(storage, me, value, round, step) {
  const o = scrib(storage)
  if (!at(o, round, 'play') || o.get('step') !== step) return false
  const book = bookOf(o.get('chain'), me, step)
  if (book < 0) return false
  const key = `e:${book}:${step}`
  if (o.get(key)) return false
  if (kindOf(step) === 'draw') {
    const ink = cleanInk(value)
    if (ink == null) return false
    o.set(key, new LiveObject({ by: me, ink }))
  } else {
    const text = cleanText(value)
    if (!text) return false
    o.set(key, new LiveObject({ by: me, text }))
  }
  return true
}

// Everyone's handed in → pass the chains on (or start the show).
export function nextStep(storage, round, step) {
  const o = scrib(storage)
  if (!at(o, round, 'play') || o.get('step') !== step) return
  const n = o.get('chain').length
  for (let b = 0; b < n; b++) if (!o.get(`e:${b}:${step}`)) return
  if (step + 1 < o.get('steps')) o.set('step', step + 1)
  else {
    o.set('phase', 'show')
    o.set('show', { book: 0, upto: 0 })
  }
}

// Time's up (or the host is fed up waiting) → blank pages for anyone missing, then move on.
export function fillMissing(storage, round, step, rnd = Math.random) {
  const o = scrib(storage)
  if (!at(o, round, 'play') || o.get('step') !== step) return
  const chain = o.get('chain')
  for (let b = 0; b < chain.length; b++) {
    const key = `e:${b}:${step}`
    if (o.get(key)) continue
    const by = workerOf(chain, b, step)
    const kind = kindOf(step)
    if (kind === 'write') o.set(key, new LiveObject({ by, text: suggestions(1, rnd)[0], auto: true })) // 🎲 a random idea
    else if (kind === 'draw') o.set(key, new LiveObject({ by, ink: '', skipped: true }))
    else o.set(key, new LiveObject({ by, text: '???', skipped: true }))
  }
  nextStep(storage, round, step)
}

// The show: reveal the next page (or the next chain). Expects where it is now,
// so two taps at once only move it one page.
export function showNext(storage, round, book, upto) {
  const o = scrib(storage)
  if (!at(o, round, 'show')) return
  const show = o.get('show')
  if (show.book !== book || show.upto !== upto) return
  if (upto + 1 < o.get('steps')) o.set('show', { book, upto: upto + 1 })
  else if (book + 1 < o.get('chain').length) o.set('show', { book: book + 1, upto: 0 })
  else finishRound(o)
}

// 😂🤩❤️ a page I've seen (not my own, not a blank). Same one again takes it back.
export function reactPage(storage, me, round, book, step, id) {
  const o = scrib(storage)
  if (!at(o, round, 'show') || !REACTIONS.some((r) => r.id === id)) return
  const show = o.get('show')
  if (book > show.book || (book === show.book && step > show.upto)) return
  if (!o.get('order').includes(me)) return
  const e = o.get(`e:${book}:${step}`)
  const page = e?.toJSON ? e.toJSON() : e
  if (!page || page.by === me || page.skipped || page.auto) return
  const key = `react:${me}:${book}:${step}`
  if (o.get(key) === id) o.delete(key)
  else o.set(key, id)
}

// 🎤 Laugh-o-meter: my phone's listening (or has stopped).
export function setMic(storage, me, round, on) {
  const o = scrib(storage)
  if (!at(o, round, 'show')) return
  if (on) o.set('mic', me)
  else if (o.get('mic') === me) o.delete('mic')
}
// How loud a page has got so far. Only ever goes up.
export function setNoise(storage, me, round, book, step, level) {
  const o = scrib(storage)
  if (!at(o, round, 'show') || o.get('mic') !== me) return
  const show = o.get('show')
  if (book > show.book || (book === show.book && step > show.upto)) return
  const n = Math.max(0, Math.min(100, Math.round(level)))
  const key = `noise:${book}:${step}`
  if (n > (o.get(key) ?? 0)) o.set(key, n)
}

function finishRound(o) {
  const s = o.toJSON()
  const tally = Object.fromEntries(s.order.map((p) => [p, { reacts: 0, laughs: 0, perfect: 0 }]))
  const perfect = []
  let loudest = null
  for (let b = 0; b < s.chain.length; b++) {
    const pages = pagesOf(s, b)
    pages.forEach((p, step) => { if (tally[p?.by]) tally[p.by].reacts += POINTS.react * Object.keys(reactsFor(s, b, step)).length })
    const loud = loudestPages(s, b)
    POINTS.laughs.forEach((n, i) => { if (tally[loud[i]?.by]) tally[loud[i].by].laughs += n })
    if (loud[0] && loud[0].level > (loudest?.level ?? 0)) loudest = { ...loud[0], book: b }
    const first = pages[0], last = pages[pages.length - 1]
    if (first && last && !last.skipped && sameWords(first.text, last.text)) {
      perfect.push(b)
      for (const p of new Set(pages.filter((e) => e && !e.skipped && !e.auto).map((e) => e.by))) if (tally[p]) tally[p].perfect += POINTS.perfect
    }
  }
  const pts = Object.fromEntries(Object.entries(tally).map(([p, t]) => [p, t.reacts + t.laughs + t.perfect]))
  const scores = { ...s.scores }
  for (const [p, n] of Object.entries(pts)) scores[p] = (scores[p] ?? 0) + n
  o.set('roundPts', pts)
  o.set('tally', tally)
  o.set('perfect', perfect)
  o.set('loudest', loudest)
  o.set('scores', scores)
  o.set('history', [...s.history, {
    round: s.round, perfect: perfect.length,
    reacts: Object.fromEntries(Object.entries(tally).map(([p, t]) => [p, t.reacts])),
    laughs: Object.fromEntries(Object.entries(tally).map(([p, t]) => [p, t.laughs])),
  }])
  o.set('phase', 'scores')
}

export function nextRound(storage, round) {
  const o = scrib(storage)
  if (!at(o, round, 'scores')) return
  const s = o.toJSON()
  if (s.round >= s.total) {
    o.set('phase', 'over')
    return
  }
  startRound(storage, Object.fromEntries(PERSIST.map((k) => [k, s[k]])), s.round + 1)
}
