// ── 🕵️ Imposter: a talking game ────────────────────────────
//
// Everyone gets the same secret word — except the Imposter. Take turns saying
// ONE clue out loud, then everyone votes (secretly, on their own phone) for
// who they think the Imposter is. A caught Imposter gets one last chance:
// pick the real word from 12 and they still get away with it!
//
// Two ways to play (host picks in the lobby):
//   • Clueless   — the Imposter KNOWS they're the Imposter, but only gets the
//                  category (+ a vague hint word, if hints are on). Classic.
//   • Undercover — the Imposter gets a SIMILAR word (Penguin → Puffin) and
//                  has NO IDEA they're the Imposter. Everyone's suspicious of
//                  everyone, including themselves.
//   • Questions  — everyone gets a QUESTION; the Imposter secretly gets a
//                  different one ("hours of sleep you need?" vs "hours of TV
//                  you could watch?"). Everyone types an answer on their phone,
//                  then all the answers + the REAL question appear at once.
//                  Whose answer doesn't fit? (No clue round, no last guess.)
//
// Everything lives in storage `imposter` (a LiveObject). Each round REPLACES it
// with a fresh one (like poker), so last round's per-player keys vanish:
//   settings     — { category, mode, hint, clueRounds, rounds, clueStyle }
//   host         — whoever started; their phone does the automatic moves
//   scores       — { name: points } over the whole game
//   counts       — { name: times they've been the Imposter } (fair picking)
//   used         — words already played this game (no repeats)
//   history      — [{ round, imposter, word, twin, caught, guessed }]
//   round, phase — phase: reveal → clues → vote → (guess) → result → … → over
//   imposter, word, twin, hint, catId, catName
//   speakOrder   — who says a clue, in order (never starts with the Clueless Imposter)
//   turn, clueTurns — clue turn number / how many clue turns this round
//   'seen:Name'  — they've looked at their word (per-player key)
//   'vote:Name'  — who they're voting for (per-player key, can change)
//   'clue:N'     — { who, text } typed clue for turn N (typed-clue mode)
//   'ans:Name'   — their answer (Questions mode; per-player key)
//   votes, tally, accused, tie, caught, guessOptions, guess, guessed, points
//
// Every move re-checks the round + phase it was made for, so a double tap or
// two phones doing the same automatic move can't do it twice.

import { LiveObject } from '../../liveblocks.config'
import { readPlayerOrder, beginTurns } from '../../engine/turns'
import { clearAnnouncements } from '../../engine/announce'
import { CATEGORIES, getCategory } from '../words/imposterWords'
import { QUESTIONS, QUESTION_CATEGORY } from '../words/imposterQuestions'

export const GUESS_CHOICES = 12

export const DEFAULT_SETTINGS = {
  category: 'mixed',
  mode: 'clueless',
  hint: 'on',
  clueRounds: 2,
  rounds: 5,
  clueStyle: 'say',
}

// Points (shown in the rules + result screen)
export const POINTS = { caughtVote: 1, escape: 2 }

// ── Pure helpers (no storage — easy to test) ────────────────

const shuffle = (list, rnd = Math.random) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Pick the Imposter. Truly random would sometimes pick the same person three
// times running (the No.1 complaint about Imposter apps), but taking strict
// turns lets everyone work out who's left. So: random, but anyone who's been
// the Imposter more often is less likely, and last round's Imposter is much
// less likely (never impossible — that would give it away).
export function pickImposter(order, counts = {}, last = '', rnd = Math.random) {
  const weights = order.map((p) => (1 / (1 + 2 * (counts[p] ?? 0))) * (p === last ? 0.25 : 1))
  let r = rnd() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < order.length; i++) {
    r -= weights[i]
    if (r <= 0) return order[i]
  }
  return order[order.length - 1]
}

// Choose this round's word: from the picked category (or any, for Mixed),
// avoiding words already used this game (starts again once they've all gone).
// In Questions mode it picks a question pair instead.
export function pickWord(categoryId, used = [], rnd = Math.random) {
  const cats = categoryId === 'mixed' ? CATEGORIES : [getCategory(categoryId) ?? CATEGORIES[0]]
  const all = categoryId === 'questions'
    ? QUESTIONS.map((q) => ({ ...q, cat: QUESTION_CATEGORY }))
    : cats.flatMap((c) => c.entries.map((e) => ({ ...e, cat: c })))
  const fresh = all.filter((e) => !used.includes(e.word))
  const pool = fresh.length > 0 ? fresh : all
  return pool[Math.floor(rnd() * pool.length)]
}

// Who speaks first? Anyone — except a Clueless Imposter (going first with no
// word is near-impossible, so good Imposter apps never do it). Then round the
// table in seat order.
export function makeSpeakOrder(order, imposter, mode, rnd = Math.random) {
  const starters = mode === 'clueless' && order.length > 1 ? order.filter((p) => p !== imposter) : order
  const first = starters[Math.floor(rnd() * starters.length)]
  const i = order.indexOf(first)
  return [...order.slice(i), ...order.slice(0, i)]
}

// The 12 words a caught Imposter chooses from: the real word + 11 others from
// the same category (never their own Undercover word — they know it's not that).
export function makeGuessOptions(catId, word, twin, rnd = Math.random) {
  const cat = getCategory(catId)
  const others = shuffle((cat?.entries ?? []).map((e) => e.word).filter((w) => w !== word && w !== twin), rnd)
  const unique = [...new Set(others)].slice(0, GUESS_CHOICES - 1)
  return shuffle([word, ...unique], rnd)
}

// Count the votes. The person with the MOST votes is voted out; a tie for the
// most means nobody is (the Imposter slips away — so agree before you vote!).
export function tallyVotes(votes, order) {
  const tally = {}
  for (const [voter, target] of Object.entries(votes)) {
    if (!order.includes(voter) || !order.includes(target) || voter === target) continue
    tally[target] = (tally[target] ?? 0) + 1
  }
  const top = Math.max(0, ...Object.values(tally))
  const leaders = Object.keys(tally).filter((p) => tally[p] === top)
  if (top === 0) return { tally, accused: '', tie: true }
  if (leaders.length > 1) return { tally, accused: '', tie: true }
  return { tally, accused: leaders[0], tie: false }
}

// Points for one round:
//   +1 to everyone who voted for the Imposter (always — good detective work)
//   +2 to the Imposter if they got away with it (not voted out, OR voted out
//      but guessed the word)
export function scoreRound({ order, imposter, votes, caught, guessed }) {
  const points = Object.fromEntries(order.map((p) => [p, 0]))
  for (const [voter, target] of Object.entries(votes)) {
    if (voter !== imposter && target === imposter && voter in points) points[voter] += POINTS.caughtVote
  }
  if (!caught || guessed) points[imposter] = (points[imposter] ?? 0) + POINTS.escape
  return points
}

// Whose turn is it to give a clue?
export const speakerAt = (imp) => (imp?.speakOrder?.length ? imp.speakOrder[(imp.turn ?? 0) % imp.speakOrder.length] : '')

// Every per-player key of one kind, as { name: value } (e.g. 'vote:').
export function keysOf(imp, prefix) {
  const out = {}
  for (const [k, v] of Object.entries(imp ?? {})) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v
  return out
}

// What THIS player sees on their secret card.
export function secretFor(imp, me) {
  if (!imp?.speakOrder?.includes(me)) return { watching: true, catName: imp?.catName, catEmoji: imp?.catEmoji }
  const base = { catName: imp.catName, catEmoji: imp.catEmoji }
  if (imp.settings?.mode === 'questions') return { ...base, question: me === imp.imposter ? imp.twin : imp.word }
  if (me !== imp.imposter) return { ...base, word: imp.word }
  if (imp.settings?.mode === 'undercover') return { ...base, word: imp.twin } // they don't know!
  return { ...base, imposter: true, hint: imp.settings?.hint === 'on' ? imp.hint : null }
}

// ── Moves (run inside a useMutation) ─────────────────────────

const PERSIST = ['settings', 'host', 'scores', 'counts', 'used', 'history', 'lastImposter']

// Start (or restart) a whole game.
export function setupImposter({ storage, playerIds, options = {}, host }) {
  const settings = { ...DEFAULT_SETTINGS, ...options }
  beginTurns(storage, playerIds) // playerOrder = the seats (currentTurn isn't used)
  storage.set('currentTurn', '')
  clearAnnouncements(storage)
  startRound(storage, {
    settings,
    host: host ?? playerIds[0],
    scores: Object.fromEntries(playerIds.map((p) => [p, 0])),
    counts: {},
    used: [],
    history: [],
    lastImposter: '',
  }, 1)
}

function startRound(storage, keep, round) {
  const order = readPlayerOrder(storage)
  const s = keep.settings
  const questions = s.mode === 'questions'
  const pick = pickWord(questions ? 'questions' : s.category, keep.used)
  const imposter = pickImposter(order, keep.counts, keep.lastImposter)
  storage.set('imposter', new LiveObject({
    ...keep,
    counts: { ...keep.counts, [imposter]: (keep.counts[imposter] ?? 0) + 1 },
    used: [...keep.used, pick.word],
    lastImposter: imposter,
    round,
    roundId: `${round}-${Date.now().toString(36)}`,
    phase: 'reveal',
    imposter,
    word: pick.word,
    twin: pick.twin,
    hint: pick.hint,
    catId: pick.cat.id,
    catName: pick.cat.name,
    catEmoji: pick.cat.emoji,
    speakOrder: makeSpeakOrder(order, imposter, s.mode),
    turn: 0,
    clueTurns: questions ? 0 : order.length * s.clueRounds,
  }))
}

const imp = (storage) => storage.get('imposter')
const at = (o, round, phase) => o && o.get('round') === round && o.get('phase') === phase

// I've seen my word.
export function markSeen(storage, me, round) {
  const o = imp(storage)
  if (!at(o, round, 'reveal') || !o.get('speakOrder').includes(me)) return
  o.set(`seen:${me}`, true)
}

// Questions mode: lock in (or change) my answer. '' takes it back.
export function giveAnswer(storage, me, text, round) {
  const o = imp(storage)
  if (!at(o, round, 'reveal') || !o.get('speakOrder').includes(me)) return
  const clean = String(text).trim().slice(0, 40)
  if (clean) {
    o.set(`ans:${me}`, clean)
    o.set(`seen:${me}`, true)
  } else {
    o.delete(`ans:${me}`)
    o.delete(`seen:${me}`)
  }
}

// Everyone's seen their word (or the host says go) → start the clues.
// Questions mode: everyone's answered → straight to the answers + vote.
export function startClues(storage, round) {
  const o = imp(storage)
  if (!at(o, round, 'reveal')) return
  o.set('phase', o.get('settings').mode === 'questions' ? 'vote' : 'clues')
  o.set('turn', 0)
}

// The speaker has said (or typed) their clue → next speaker, or vote time.
// `turn` is the clue turn this was for, so a double tap only counts once.
export function finishClue(storage, round, turn, text = '') {
  const o = imp(storage)
  if (!at(o, round, 'clues') || o.get('turn') !== turn) return
  const who = speakerAt(o.toJSON())
  const clean = String(text).trim().slice(0, 30)
  if (clean) o.set(`clue:${turn}`, { who, text: clean })
  const next = turn + 1
  o.set('turn', next)
  if (next >= o.get('clueTurns')) o.set('phase', 'vote')
}

// Straight to the vote (host, when everyone's heard enough).
export function skipToVote(storage, round) {
  const o = imp(storage)
  if (!at(o, round, 'clues')) return
  o.set('phase', 'vote')
}

// Not sure yet? Another lap of clues (the votes so far are cleared).
export function moreClues(storage, round) {
  const o = imp(storage)
  if (!at(o, round, 'vote') || o.get('settings').mode === 'questions') return
  for (const k of o.keys()) if (k.startsWith('vote:')) o.delete(k)
  const n = o.get('speakOrder').length
  const turn = o.get('turn')
  // Carry on round the table from wherever we stopped.
  o.set('clueTurns', turn + n)
  o.set('phase', 'clues')
}

export function castVote(storage, me, target, round) {
  const o = imp(storage)
  if (!at(o, round, 'vote')) return
  const order = o.get('speakOrder')
  if (!order.includes(me) || !order.includes(target) || me === target) return
  o.set(`vote:${me}`, target)
}

// Count the votes (one phone, once everyone's voted — or the host says so).
export function countVotes(storage, round) {
  const o = imp(storage)
  if (!at(o, round, 'vote')) return
  const snap = o.toJSON()
  const votes = keysOf(snap, 'vote:')
  if (Object.keys(votes).length === 0) return
  const { tally, accused, tie } = tallyVotes(votes, snap.speakOrder)
  const caught = !tie && accused === snap.imposter
  o.set('votes', votes)
  o.set('tally', tally)
  o.set('accused', accused)
  o.set('tie', tie)
  o.set('caught', caught)
  if (caught && snap.settings.mode !== 'questions') { // no last guess in Questions mode — the question's been shown
    o.set('guessOptions', makeGuessOptions(snap.catId, snap.word, snap.settings.mode === 'undercover' ? snap.twin : ''))
    o.set('phase', 'guess')
  } else {
    finish(o, false)
  }
}

// The caught Imposter's last chance. `word` = '' means they ran out of time
// (or their phone vanished and the host skipped them).
export function makeGuess(storage, me, word, round) {
  const o = imp(storage)
  if (!at(o, round, 'guess')) return
  if (me && me !== o.get('imposter')) return
  o.set('guess', word)
  finish(o, !!word && word === o.get('word'))
}

function finish(o, guessed) {
  const snap = o.toJSON()
  const points = scoreRound({ order: snap.speakOrder, imposter: snap.imposter, votes: snap.votes ?? {}, caught: snap.caught, guessed })
  const scores = { ...snap.scores }
  for (const [p, n] of Object.entries(points)) scores[p] = (scores[p] ?? 0) + n
  o.set('guessed', guessed)
  o.set('points', points)
  o.set('scores', scores)
  o.set('history', [...(snap.history ?? []), {
    round: snap.round, imposter: snap.imposter, word: snap.word, twin: snap.twin, caught: snap.caught, guessed,
  }])
  o.set('phase', 'result')
}

// Next round — or, after the last one, the final scores.
export function nextRound(storage, round) {
  const o = imp(storage)
  if (!at(o, round, 'result')) return
  const snap = o.toJSON()
  if (round >= snap.settings.rounds) {
    o.set('phase', 'over')
    return
  }
  const keep = Object.fromEntries(PERSIST.map((k) => [k, snap[k]]))
  startRound(storage, keep, round + 1)
}

// Final standings, best first (ties share a place).
export function standings(imp) {
  const scores = imp?.scores ?? {}
  return Object.keys(scores).sort((a, b) => scores[b] - scores[a])
}

// ── 🥁 The beats of the big reveal (phones and the 📺 TV play the same ones) ──
// `me` = whose phone it is ("YOU were the Imposter!"); leave it out for the TV.
export function voteSteps(imp, me) {
  const n = imp.tally?.[imp.accused] ?? 0
  const steps = [{ at: 0, title: '🗳️ The votes are in…', sound: 'drum' }]
  if (imp.tie) {
    steps.push({ at: 2400, title: "🤝 It's a TIE!", sub: 'Nobody is voted out…', sound: 'slam' })
    steps.push(imp.imposter === me
      ? { at: 4200, title: '😎 You were the Imposter!', sub: '…and you slipped away', who: me, tone: 'good', sound: 'fanfare', confetti: true }
      : { at: 4200, title: `🕵️ ${imp.imposter} was the Imposter!`, sub: '…and slipped away', who: imp.imposter, tone: 'bad', sound: 'sad' })
    return steps
  }
  steps.push({ at: 2400, title: imp.accused === me ? 'YOU' : imp.accused, sub: `voted out with ${n} vote${n === 1 ? '' : 's'}`, who: imp.accused, sound: 'slam' })
  if (imp.caught) {
    const q = imp.settings.mode === 'questions'
    steps.push(imp.accused === me
      ? { at: 4300, title: '😱 …IS THE IMPOSTER!', sub: q ? `Busted! Your question was “${imp.twin}”` : 'Busted! Quick — guess the word to steal the round…', who: me, tone: 'bad', sound: 'buzz' }
      : { at: 4300, title: '🎯 …IS THE IMPOSTER!', sub: q ? `Their question was “${imp.twin}”` : `Now ${imp.accused} gets one guess at the word…`, who: imp.accused, tone: 'good', sound: 'fanfare', confetti: true })
  } else {
    const iWasIt = imp.imposter === me
    steps.push({ at: 4300, title: '😬 …was INNOCENT!', sub: 'Wrong person!', who: imp.accused, tone: iWasIt ? 'good' : 'bad', sound: 'buzz' })
    steps.push(iWasIt
      ? { at: 6200, title: '😎 The Imposter was YOU!', sub: 'You got away with it!', who: me, tone: 'good', sound: 'fanfare', confetti: true }
      : { at: 6200, title: `🕵️ The Imposter was ${imp.imposter}!`, sub: 'They got away with it!', who: imp.imposter, tone: 'bad', sound: 'sad' })
  }
  return steps
}

export function guessSteps(imp, me) {
  const mine = imp.imposter === me
  if (!imp.guess) return [{ at: 0, title: '⏱️ No guess!', sub: 'The detectives win this round!', tone: mine ? 'bad' : 'good', sound: mine ? 'sad' : 'fanfare', confetti: !mine }]
  return [
    { at: 0, title: mine ? 'You guess…' : `${imp.imposter} guesses…`, sub: `“${imp.guess}”?`, who: imp.imposter, sound: 'snapdrum' },
    imp.guessed
      ? { at: 2000, title: '✅ CORRECT!', sub: mine ? `It was ${imp.word} — you steal the round! 😎` : `It was ${imp.word} — the Imposter steals the round!`, who: imp.imposter, tone: mine ? 'good' : 'bad', sound: mine ? 'fanfare' : 'slam', confetti: mine }
      : { at: 2000, title: '❌ WRONG!', sub: `It was ${imp.word} — the detectives win!`, tone: mine ? 'bad' : 'good', sound: mine ? 'sad' : 'fanfare', confetti: !mine },
  ]
}
