// ── 🤪 Gobbledygook: a talking game ─────────────────────────
//
// Everyone's phone shows a line of nonsense words — "Pole Lab Air" — that
// SOUND like a well-known phrase when you say them out loud ("polar bear").
// Everyone reads it out loud, over and over, faster and faster, and SHOUTS
// the answer the moment they hear it.
// One player is the JUDGE: only their phone has the real phrase (hold to
// see). They tap the name of whoever shouted it first. Their word is final!
//   got it 2 points · got it after the judge gave a 💡 hint 1 point.
// The judge does PER_TURN phrases in a row, then the job moves round the
// table. Most points at the end wins.
//
// Everything lives in storage `gobble` (a LiveObject), REPLACED every phrase:
//   settings — { category, laps, timer }
//   host     — whoever started; their phone does the automatic moves
//   scores   — { name: points }, history — [{ n, judge, phrase, winner, pts, hint }]
//   used     — phrase ids already played (no repeats until they run out)
//   order, total — players in judging order, how many phrases in the game
//   n        — this phrase's number (1…total), judge — who's judging it
//   phrase   — its id in PHRASES, hint — has the judge given the hint?
//   phase    — play → result → … → over
//   winner   — who got it (null = nobody), pts — what they scored
//
// Every move re-checks the phrase number + phase it was made for, so double
// taps and two phones doing the same automatic move are harmless.

import { LiveObject } from '../../liveblocks.config'
import { readPlayerOrder, beginTurns } from '../../engine/turns'
import { clearAnnouncements } from '../../engine/announce'
import { PHRASES, phrasesIn } from '../words/gobblePhrases'

export const DEFAULT_GOBBLE = { category: 'mixed', laps: 1, timer: 60 }
export const PER_TURN = 3 // phrases each judge does in a row
export const POINTS = { clean: 2, hinted: 1 }

export const phraseOf = (g) => PHRASES[g?.phrase] ?? null
export const guessersOf = (g) => (g?.order ?? []).filter((p) => p !== g?.judge)
export const judgeFor = (order, n) => order[Math.floor((n - 1) / PER_TURN) % order.length]

// "A nice cup of tea" → "A ▢▢▢▢ ▢▢▢ ▢▢ ▢▢▢": the first word, then a box per letter.
// One word only ("Spider-Man") → just its first letter: "S▢▢▢▢▢-▢▢▢".
export function hintFor(real) {
  const box = (w) => w.replace(/[A-Za-z]/g, '▢')
  const [first, ...rest] = real.split(' ')
  if (rest.length === 0) return first.charAt(0) + box(first.slice(1))
  return [first, ...rest.map(box)].join(' ')
}

// A phrase from the category nobody's had yet (then repeats, if it runs out).
export function pickPhrase(category, used = [], rnd = Math.random) {
  const all = phrasesIn(category)
  let pool = all.filter((id) => !used.includes(id))
  if (pool.length === 0) pool = all
  return pool[Math.floor(rnd() * pool.length)]
}

export function standings(g) {
  const scores = g?.scores ?? {}
  return Object.keys(scores).sort((a, b) => scores[b] - scores[a])
}

// ── Moves (run inside a useMutation) ─────────────────────────

const PERSIST = ['settings', 'host', 'scores', 'history', 'used', 'order', 'total']

export function setupGobble({ storage, playerIds, options = {}, host }) {
  const settings = { ...DEFAULT_GOBBLE, ...options }
  beginTurns(storage, playerIds)
  storage.set('currentTurn', '')
  clearAnnouncements(storage)
  startPhrase(storage, {
    settings,
    host: host ?? playerIds[0],
    scores: Object.fromEntries(playerIds.map((p) => [p, 0])),
    history: [],
    used: [],
    order: playerIds,
    total: playerIds.length * settings.laps * PER_TURN,
  }, 1)
}

function startPhrase(storage, keep, n) {
  const order = keep.order.length ? keep.order : readPlayerOrder(storage)
  const phrase = pickPhrase(keep.settings.category, keep.used)
  storage.set('gobble', new LiveObject({
    ...keep,
    used: [...keep.used, phrase],
    n,
    roundId: `${n}-${Date.now().toString(36)}`,
    judge: judgeFor(order, n),
    phrase,
    hint: false,
    phase: 'play',
    winner: null,
    pts: 0,
  }))
}

const gob = (storage) => storage.get('gobble')
const at = (o, n, phase) => o && o.get('n') === n && o.get('phase') === phase

// The judge gives everyone the 💡 hint (first word + letter boxes). Worth less after.
export function giveHint(storage, me, n) {
  const o = gob(storage)
  if (!at(o, n, 'play') || o.get('judge') !== me) return
  o.set('hint', true)
}

// The judge says who got it (null = nobody). `force` lets the in-charge
// phone end it as "nobody" when the judge's phone is away or time's long up.
export function award(storage, me, winner, n, { force = false } = {}) {
  const o = gob(storage)
  if (!at(o, n, 'play')) return
  if (!force && o.get('judge') !== me) return
  if (winner != null && !guessersOf(o.toJSON()).includes(winner)) return
  const pts = winner == null ? 0 : o.get('hint') ? POINTS.hinted : POINTS.clean
  const scores = { ...o.get('scores') }
  if (winner != null) scores[winner] = (scores[winner] ?? 0) + pts
  o.set('winner', winner)
  o.set('pts', pts)
  o.set('scores', scores)
  o.set('history', [...o.get('history'), {
    n, judge: o.get('judge'), phrase: o.get('phrase'), winner, pts, hint: o.get('hint'),
  }])
  o.set('phase', 'result')
}

// "Oops, wrong person!" — the judge changes who got it, on the result screen.
export function changeWinner(storage, me, winner, n) {
  const o = gob(storage)
  if (!at(o, n, 'result') || o.get('judge') !== me) return
  if (winner === o.get('winner')) return
  if (winner != null && !guessersOf(o.toJSON()).includes(winner)) return
  const scores = { ...o.get('scores') }
  const old = o.get('winner')
  if (old != null) scores[old] -= o.get('pts')
  const pts = winner == null ? 0 : o.get('hint') ? POINTS.hinted : POINTS.clean
  if (winner != null) scores[winner] = (scores[winner] ?? 0) + pts
  o.set('winner', winner)
  o.set('pts', pts)
  o.set('scores', scores)
  const history = o.get('history')
  o.set('history', [...history.slice(0, -1), { ...history[history.length - 1], winner, pts }])
}

export function nextPhrase(storage, n) {
  const o = gob(storage)
  if (!at(o, n, 'result')) return
  const snap = o.toJSON()
  if (snap.n >= snap.total) {
    o.set('phase', 'over')
    return
  }
  const keep = Object.fromEntries(PERSIST.map((k) => [k, snap[k]]))
  startPhrase(storage, keep, snap.n + 1)
}
