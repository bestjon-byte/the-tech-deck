// ── 🤥 Joshage: a talking game of fibs ──────────────────────
//
// Our own game in the "bluff the answer" genre (like the old dictionary game).
// A weird-but-TRUE fact comes up with a word missing:
//     "Scotland's official national animal is the ____."
// Everyone secretly writes a FIB to fill the blank — something believable
// enough to fool the others. Then every fib AND the truth are shuffled
// together, and everyone tries to pick the truth.
//   ✅ find the truth  → +1000
//   🤥 each player who falls for YOUR fib → +500
//   ❤️ each like your fib gets → +100
// Points double halfway through, and the last question — THE BIG FIB — is
// worth triple. Joshage adds a few fibs of its own (🤖) so there are always
// enough to choose from, even with 2 players.
//
// Modes (lobby):
//   trivia — the questions from words/joshageQuestions.js. Each question one
//            player (round the table) picks from 4 mystery topics.
//   us     — 👨‍👩‍👧 "All about us": first everyone answers questions about
//            THEMSELVES ("Mum's secret talent is ____"). Then each one comes up
//            and everyone else fibs about that person. The person in the hot
//            seat scores for everyone who gets it wrong.
//
// Everything lives in storage `joshage` (a LiveObject), REPLACED every
// question so last question's per-player keys vanish (same trick as Imposter):
//   settings — { mode, length, about (us-mode category), laps, timer, voice }
//   host, order, total, scores { name: pts }, stats { name: { found, fooled, likes } }
//   history  — [{ q, text, answer, gains }],  used — trivia question indexes
//              (starts with ones the host's phone has seen lately: lib/seen.js)
//   queue    — (us mode) [{ about, subject, text, truth, fibs }] built after the truths
//   q, qid, mult — question number (1…total), its id, points ×1/×2/×3
//   phase    — truths → pick → lie → vote → reveal → … → over
//   picker, choices — (trivia) who picks, and 4 question indexes to pick from
//   item     — the question: { idx?, about?, topic, text, answer, alts, fibs, subject? }
//   'pr:Name' / 't:Name' — (truths phase) your questions / your true answers
//   'lie:Name'  — your fib,  'pick:Name' — the option you think is true,
//   'like:Name' — [option ids] you ❤️'d
//   opts     — the shuffled choices [{ id, text, kind: truth|lie|house, by: [names] }]
//   gains, steps — set at the reveal: points this question + the reveal order
//
// Every move re-checks the question + phase it was made for.

import { LiveObject } from '../../liveblocks.config'
import { beginTurns } from '../../engine/turns'
import { clearAnnouncements } from '../../engine/announce'
import { QUESTIONS } from '../words/joshageQuestions'
import { ABOUT_PROMPTS, MIXED, aboutText, pickAbout } from '../words/aboutQuestions'
import { seenList } from '../../lib/seen'

export const DEFAULT_JOSHAGE = { mode: 'trivia', length: 7, about: MIXED, laps: 1, timer: 'chill', voice: 'on' }

export const POINTS = { truth: 1000, fool: 500, like: 100, hotSeat: 500 }
export const MAX_LIE = 40
export const MIN_OPTIONS = 5 // Joshage tops up with its own fibs to at least this many

// Seconds on each phone's clock (null = no clock).
export const TIMERS = {
  off: null,
  quick: { pick: 15, lie: 45, vote: 25 },
  chill: { pick: 25, lie: 90, vote: 45 },
}

// Points multiplier: ×1 for the first half, ×2 for the second, ×3 for the last.
export function multFor(q, total) {
  if (q >= total) return 3
  return q > Math.ceil((total - 1) / 2) ? 2 : 1
}

// ── Comparing answers ────────────────────────────────────────
const NUMS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, fifty: 50, hundred: 100, thousand: 1000,
}
const LITTLE = ['a', 'an', 'the', 'some', 'his', 'her', 'their', 'its', 'my', 'your']

// "The Unicorns!" → "unicorn", "Eight" → "8", "L'Œuf" → "loeuf".
export function norm(s) {
  let t = String(s ?? '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  t = t.normalize('NFD').replace(/[̀-ͯ]/g, '')
  t = t.replace(/&/g, ' and ').replace(/['’‘`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  let words = t.split(' ').filter(Boolean).map((w) => (NUMS[w] != null ? String(NUMS[w]) : w))
  while (words.length > 1 && LITTLE.includes(words[0])) words = words.slice(1)
  words = words.map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
  return words.join(' ')
}

// Typos between two words (a swap of two letters counts as one).
function typos(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}
const closeWords = (a, b) => {
  const short = Math.min(a.length, b.length)
  if (/\d/.test(a) || /\d/.test(b)) return a === b
  return typos(a, b) <= (short >= 8 ? 2 : short >= 4 ? 1 : 0)
}

// Do two answers say the SAME thing? "The Unicorns" = "unicorn", and a typo
// or two is fine ("Unicron"), but "ears" ≠ "paws".
function sameWords(a, b) {
  if (!a || !b) return false
  if (a === b || a.replaceAll(' ', '') === b.replaceAll(' ', '')) return true
  const aw = a.split(' '), bw = b.split(' ')
  return aw.length === bw.length && aw.every((w, i) => closeWords(w, bw[i]))
}

// Two fibs that would show up as the same option (used for "already written").
export const sameFib = (x, y) => sameWords(norm(x), norm(y))

// Is `guess` the same answer as `real` (or near enough to give it away)?
export function sameAnswer(guess, real) {
  const a = norm(guess), b = norm(real)
  if (!a || !b) return false
  if (sameWords(a, b)) return true
  const aw = a.split(' '), bw = b.split(' ')
  // Every word of the answer is in there: "a bell tower" gives away "bell",
  // "8 mph" gives away "8" (but "18" doesn't, and "8 and a half miles" is fine).
  const have = new Set(aw)
  if (bw.every((w) => have.has(w)) && (bw.every((w) => w.length >= 3) || aw.length <= bw.length + 1)) return true
  return false
}

export const truthsOf = (item) => [item?.answer, ...(item?.alts ?? [])].filter((x) => norm(x))
export const isTruth = (item, text) => truthsOf(item).some((t) => sameAnswer(text, t))

// Why a fib can't be used (null = fine):
//   'empty' · 'truth' (it's actually the answer!) · 'taken' (someone wrote it already)
export function checkLie(item, text, othersLies = []) {
  const t = String(text ?? '').trim()
  if (!norm(t)) return 'empty'
  if (isTruth(item, t)) return 'truth'
  // Only a real duplicate counts — "a field" isn't taken just because someone
  // else wrote "a farmer's field" (that word-inside check is for the truth).
  if (othersLies.some((o) => sameFib(t, o))) return 'taken'
  return null
}

// How an option is shown: same style for everyone so the truth can't be
// spotted by its capital letters or full stop. "a Unicorn." → "UNICORN"
export function showText(s) {
  let t = String(s ?? '').trim().replace(/\s+/g, ' ')
  if (/[a-z0-9]/i.test(t)) t = t.replace(/[.!?,;:]+$/, '')
  t = t.replace(/^(a|an|the)\s+(?=\S)/i, '')
  return t.toUpperCase()
}

// "🎲 Lie for me" ideas for this player: Joshage's fibs that nobody else has
// used, in a different order for each player.
export function fibIdeas(item, me, qid, taken = []) {
  const ok = (item?.fibs ?? []).filter((f) => !isTruth(item, f) && !taken.some((t) => sameFib(f, t)))
  if (!ok.length) return []
  let h = 0
  for (const ch of `${me}:${qid}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const start = h % ok.length
  return [...ok.slice(start), ...ok.slice(0, start)]
}

export function keysOf(s, prefix) {
  const out = {}
  for (const [k, v] of Object.entries(s ?? {})) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v
  return out
}

export const subjectOf = (s) => s?.item?.subject ?? null
export const liarsOf = (s) => (s?.order ?? []).filter((p) => p !== subjectOf(s))
export const votersOf = liarsOf

export function standings(s) {
  const scores = s?.scores ?? {}
  return Object.keys(scores).sort((a, b) => scores[b] - scores[a])
}

function shuffle(list, rnd = Math.random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Every lie (merged when two people wrote the same thing), the truth, and
// Joshage's own fibs to make up the numbers — shuffled.
export function buildOptions(item, lies, rnd = Math.random) {
  const groups = []
  for (const [p, text] of Object.entries(lies)) {
    if (!norm(text) || isTruth(item, text)) continue
    const g = groups.find((x) => norm(x.text) === norm(text))
    if (g) g.by.push(p)
    else groups.push({ text: String(text).trim(), by: [p] })
  }
  const opts = [{ id: 't', text: item.answer, kind: 'truth', by: [] }]
  groups.forEach((g, i) => opts.push({ id: `l${i}`, text: g.text, kind: 'lie', by: g.by }))
  const need = Math.max(1, MIN_OPTIONS - opts.length)
  const fibs = shuffle((item.fibs ?? []).filter((f) => !isTruth(item, f) && !groups.some((g) => sameAnswer(f, g.text))), rnd)
  fibs.slice(0, need).forEach((f, i) => opts.push({ id: `h${i}`, text: f, kind: 'house', by: [] }))
  return shuffle(opts, rnd)
}

// Four questions from different topics that haven't been played yet.
export function pickChoices(used = [], rnd = Math.random, count = 4) {
  let pool = QUESTIONS.map((_, i) => i).filter((i) => !used.includes(i))
  if (pool.length < count) pool = QUESTIONS.map((_, i) => i).filter((i) => !used.slice(-count).includes(i))
  const out = []
  for (const i of shuffle(pool, rnd)) {
    if (out.some((j) => QUESTIONS[j].topic === QUESTIONS[i].topic)) continue
    out.push(i)
    if (out.length === count) break
  }
  return out
}

const triviaItem = (idx) => ({ idx, ...QUESTIONS[idx] })

// ── Scoring (pure) ───────────────────────────────────────────
// Who scored what for one question, plus the order to reveal the options:
// the fibs people fell for (fewest first), then the truth.
export function scoreQuestion(s) {
  const opts = s.opts ?? []
  const picks = keysOf(s, 'pick:')
  const likes = keysOf(s, 'like:')
  const m = s.mult ?? 1
  const gains = {}
  const add = (p, n) => { gains[p] = (gains[p] ?? 0) + n }
  const found = [], fooled = {}, liked = {}
  for (const p of s.order ?? []) gains[p] = 0
  for (const [p, id] of Object.entries(picks)) {
    const o = opts.find((x) => x.id === id)
    if (!o || o.by.includes(p)) continue
    if (o.kind === 'truth') { add(p, POINTS.truth * m); found.push(p) }
    if (o.kind === 'lie') for (const a of o.by) { add(a, POINTS.fool * m); fooled[a] = (fooled[a] ?? 0) + 1 }
  }
  const subject = s.item?.subject
  if (subject) {
    const wrong = Object.entries(picks).filter(([p, id]) => p !== subject && id !== 't' && opts.some((o) => o.id === id)).length
    if (wrong) add(subject, POINTS.hotSeat * m * wrong)
  }
  for (const [p, ids] of Object.entries(likes)) {
    for (const id of ids ?? []) {
      const o = opts.find((x) => x.id === id)
      if (o?.kind !== 'lie') continue
      for (const a of o.by) if (a !== p) { add(a, POINTS.like); liked[a] = (liked[a] ?? 0) + 1 }
    }
  }
  const pickers = (id) => Object.keys(picks).filter((p) => picks[p] === id)
  const steps = opts
    .filter((o) => o.kind !== 'truth' && pickers(o.id).length > 0)
    .sort((a, b) => pickers(a.id).length - pickers(b.id).length)
    .map((o) => o.id)
  steps.push('t')
  return { gains, steps, found, fooled, liked }
}

// ── Moves (run inside a useMutation) ─────────────────────────

const PERSIST = ['settings', 'host', 'order', 'total', 'scores', 'stats', 'history', 'used', 'queue']

export function setupJoshage({ storage, playerIds, options = {}, host }) {
  const settings = { ...DEFAULT_JOSHAGE, ...options }
  beginTurns(storage, playerIds)
  storage.set('currentTurn', '')
  clearAnnouncements(storage)
  const keep = {
    settings,
    host: host ?? playerIds[0],
    order: playerIds,
    total: settings.length,
    scores: Object.fromEntries(playerIds.map((p) => [p, 0])),
    stats: Object.fromEntries(playerIds.map((p) => [p, { found: 0, fooled: 0, likes: 0 }])),
    history: [],
    used: seenList('trivia').map((t) => QUESTIONS.findIndex((x) => x.text === t)).filter((i) => i >= 0),
    queue: [],
  }
  if (settings.mode !== 'us') {
    startQuestion(storage, keep, 1)
    return
  }
  // 👨‍👩‍👧 First everyone answers questions about themselves.
  const perPlayer = settings.laps
  const deck = pickAbout(playerIds.length * perPlayer, { cat: settings.about, seen: seenList('about') })
  const state = { ...keep, total: playerIds.length * perPlayer, q: 0, qid: `t-${Date.now().toString(36)}`, phase: 'truths' }
  playerIds.forEach((p, i) => {
    state[`pr:${p}`] = Array.from({ length: perPlayer }, (_, k) => deck[(i * perPlayer + k) % deck.length])
  })
  storage.set('joshage', new LiveObject(state))
}

function startQuestion(storage, keep, q) {
  const s = { ...keep, q, qid: `${q}-${Date.now().toString(36)}`, mult: multFor(q, keep.total) }
  if (keep.settings.mode === 'us') {
    const it = keep.queue[q - 1]
    s.item = { about: it.about, topic: `All about ${it.subject}`, text: it.text, answer: it.truth, alts: [], fibs: it.fibs, subject: it.subject }
    s.phase = 'lie'
  } else if (q >= keep.total) {
    // THE BIG FIB: no choosing — a surprise question.
    s.item = triviaItem(pickChoices(keep.used, Math.random, 1)[0])
    s.phase = 'lie'
  } else {
    s.picker = keep.order[(q - 1) % keep.order.length]
    s.choices = pickChoices(keep.used)
    s.phase = 'pick'
  }
  storage.set('joshage', new LiveObject(s))
}

const jo = (storage) => storage.get('joshage')
const at = (o, q, phase) => o && o.get('q') === q && o.get('phase') === phase

// ── 👨‍👩‍👧 Truths (us mode) ──
export function rerollPrompt(storage, me, slot) {
  const o = jo(storage)
  if (!at(o, 0, 'truths') || o.get(`t:${me}`)) return
  const mine = o.get(`pr:${me}`)
  if (!mine || slot < 0 || slot >= mine.length) return
  const s = o.toJSON()
  const taken = Object.values(keysOf(s, 'pr:')).flat()
  const [fresh] = pickAbout(1, { cat: s.settings.about, seen: seenList('about'), skip: taken })
  if (fresh == null) return
  const next = [...mine]
  next[slot] = fresh
  o.set(`pr:${me}`, next)
}

export function submitTruths(storage, me, answers) {
  const o = jo(storage)
  if (!at(o, 0, 'truths') || !o.get('order').includes(me)) return
  const mine = o.get(`pr:${me}`) ?? []
  const clean = (answers ?? []).map((a) => String(a ?? '').trim().slice(0, MAX_LIE))
  if (clean.length !== mine.length || clean.some((a) => !norm(a))) return
  o.set(`t:${me}`, clean)
}

export function editTruths(storage, me) {
  const o = jo(storage)
  if (!at(o, 0, 'truths')) return
  o.delete(`t:${me}`)
}

// Everyone's answered (or the host moves on) → line up the hot-seat questions.
export function startQuestions(storage) {
  const o = jo(storage)
  if (!at(o, 0, 'truths')) return
  const s = o.toJSON()
  const queue = []
  for (let lap = 0; lap < s.settings.laps; lap++) {
    for (const p of s.order) {
      const truth = s[`t:${p}`]?.[lap]
      const idx = s[`pr:${p}`]?.[lap]
      if (!truth || idx == null) continue
      queue.push({ about: idx, subject: p, text: aboutText(ABOUT_PROMPTS[idx], p), truth, fibs: ABOUT_PROMPTS[idx].fibs })
    }
  }
  const keep = Object.fromEntries(PERSIST.map((k) => [k, s[k]]))
  keep.queue = queue
  keep.total = queue.length
  if (!queue.length) {
    o.set('total', 0)
    o.set('phase', 'over')
    return
  }
  startQuestion(storage, keep, 1)
}

// ── 🎭 Pick a topic (trivia) ──
export function pickTopic(storage, me, idx, q) {
  const o = jo(storage)
  if (!at(o, q, 'pick') || o.get('picker') !== me || !o.get('choices').includes(idx)) return
  o.set('item', triviaItem(idx))
  o.set('phase', 'lie')
}

// The picker's phone has gone (or their clock ran out) → pick at random.
export function autoPick(storage, q) {
  const o = jo(storage)
  if (!at(o, q, 'pick')) return
  const c = o.get('choices')
  o.set('item', triviaItem(c[Math.floor(Math.random() * c.length)]))
  o.set('phase', 'lie')
}

// ── 🤥 Fibs ──
// Returns null if the fib went in, otherwise why not ('truth' / 'taken' / 'empty').
export function submitLie(storage, me, text, q) {
  const o = jo(storage)
  if (!at(o, q, 'lie')) return 'late'
  const s = o.toJSON()
  if (!liarsOf(s).includes(me)) return 'late'
  const clean = String(text ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_LIE)
  const others = Object.entries(keysOf(s, 'lie:')).filter(([p]) => p !== me).map(([, t]) => t)
  const why = checkLie(s.item, clean, others)
  if (why) return why
  o.set(`lie:${me}`, clean)
  return null
}

export function takeBackLie(storage, me, q) {
  const o = jo(storage)
  if (!at(o, q, 'lie')) return
  o.delete(`lie:${me}`)
}

// Everyone's fibbed (or time's up / the host moves on) → shuffle the choices.
export function startVote(storage, q) {
  const o = jo(storage)
  if (!at(o, q, 'lie')) return
  const s = o.toJSON()
  o.set('opts', buildOptions(s.item, keysOf(s, 'lie:')))
  o.set('phase', 'vote')
}

// ── 🔍 Find the truth ──
export function castPick(storage, me, id, q) {
  const o = jo(storage)
  if (!at(o, q, 'vote')) return
  const s = o.toJSON()
  const opt = s.opts.find((x) => x.id === id)
  if (!votersOf(s).includes(me) || !opt || opt.by.includes(me)) return
  o.set(`pick:${me}`, id)
}

export function toggleLike(storage, me, id, q) {
  const o = jo(storage)
  if (!at(o, q, 'vote')) return
  const s = o.toJSON()
  const opt = s.opts.find((x) => x.id === id)
  if (!s.order.includes(me) || !opt || opt.by.includes(me)) return
  const now = s[`like:${me}`] ?? []
  o.set(`like:${me}`, now.includes(id) ? now.filter((x) => x !== id) : [...now, id])
}

// Everyone's picked (or time's up) → score it and start the reveal.
export function reveal(storage, q) {
  const o = jo(storage)
  if (!at(o, q, 'vote')) return
  const s = o.toJSON()
  const { gains, steps, found, fooled, liked } = scoreQuestion(s)
  const scores = { ...s.scores }
  const stats = { ...s.stats }
  for (const [p, n] of Object.entries(gains)) scores[p] = (scores[p] ?? 0) + n
  for (const p of Object.keys(scores)) {
    const st = { ...(stats[p] ?? { found: 0, fooled: 0, likes: 0 }) }
    if (found.includes(p)) st.found += 1
    st.fooled += fooled[p] ?? 0
    st.likes += liked[p] ?? 0
    stats[p] = st
  }
  o.set('gains', gains)
  o.set('steps', steps)
  o.set('scores', scores)
  o.set('stats', stats)
  o.set('history', [...s.history, { q, text: s.item.text, answer: s.item.answer, subject: s.item.subject ?? null, gains }])
  if (s.item.idx != null) o.set('used', [...s.used, s.item.idx])
  o.set('phase', 'reveal')
}

export function nextQuestion(storage, q) {
  const o = jo(storage)
  if (!at(o, q, 'reveal')) return
  const s = o.toJSON()
  if (q >= s.total) {
    o.set('phase', 'over')
    return
  }
  startQuestion(storage, Object.fromEntries(PERSIST.map((k) => [k, s[k]])), q + 1)
}
