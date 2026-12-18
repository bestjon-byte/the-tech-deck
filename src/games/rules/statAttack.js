import { LiveObject } from '../../liveblocks.config'
import { beginTurns, readPlayerOrder } from '../../engine/turns'
import { clearAnnouncements } from '../../engine/announce'
import { getPack, statOf, strength } from '../packs'

// ── ⚡ Stat Attack ──────────────────────────────────────────
// Our own game in the "top card, best stat wins" genre (the one everyone
// carries round in a little plastic box). The whole pack is dealt out face
// down. Everyone can only see their OWN top card. The chooser picks a stat
// from it; everyone's top card is compared on that stat, and the best one
// wins all of them. A draw → the cards go in the middle, and the same player
// picks again; whoever wins the next one takes the middle too.
//
// State in `statAttack` (one LiveObject for the whole game — piles carry on):
//   pack        'cars' | 'planes' | 'fish' | 'sweets' (any id in games/packs)
//   limit       'all' (play till one player has every card) or a number of rounds
//   round       1, 2, 3…  (every pick is a round)
//   phase       'pick' → 'reveal' → 'pick' … → 'over'
//   chooser     who picks the stat this round (also kept in `currentTurn`)
//   pile:Name   that player's cards, top first (card numbers from the pack)
//   pot         cards sitting in the middle after a draw
//   result      { round, stat, chooser, plays: [{ p, card, value }], winner, tied, potBefore }
//   winner, endedBy ('all' | 'rounds') once it's over
//
// Every move re-checks the round + phase it was made for, so a double tap or
// two phones doing the same automatic move can't do it twice. Finishing a
// round is worked out only from what's in storage (no dice), so even if two
// phones did it at the very same moment they'd write the same thing.

export const DEFAULT_STAT_ATTACK = { pack: 'cars', limit: 'all' }
export const MAX_PLAYERS = 6

const shuffle = (list) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function setupStatAttack({ storage, playerIds, options = {} }) {
  const pack = getPack(options.pack ?? DEFAULT_STAT_ATTACK.pack)
  const limit = options.limit === 'all' || options.limit == null ? 'all' : Number(options.limit)
  // A random first chooser, and the dealing starts with them.
  const first = Math.floor(Math.random() * playerIds.length)
  const order = [...playerIds.slice(first), ...playerIds.slice(0, first)]
  beginTurns(storage, playerIds)
  storage.set('currentTurn', order[0])

  const state = {
    pack: pack.id, limit, round: 1, phase: 'pick', chooser: order[0],
    pot: [], result: null, winner: null, endedBy: null,
  }
  for (const p of playerIds) state[`pile:${p}`] = []
  shuffle(pack.cards.map((c) => c.n)).forEach((n, i) => state[`pile:${order[i % order.length]}`].push(n))
  storage.set('statAttack', new LiveObject(state))
  clearAnnouncements(storage)
}

// ── Reading the state (works on a plain snapshot OR the LiveObject) ──
const getter = (s) => (typeof s?.get === 'function' ? (k) => s.get(k) : (k) => s?.[k])
export const pileOf = (s, p) => getter(s)(`pile:${p}`) ?? []
export const stillIn = (s, order) => order.filter((p) => pileOf(s, p).length > 0)

// Who's next to choose if `from` can't (they've run out): the next player round the table with cards.
function nextChooser(s, order, from) {
  const i = order.indexOf(from)
  for (let k = 0; k < order.length; k++) {
    const p = order[(i + k + order.length) % order.length]
    if (pileOf(s, p).length > 0) return p
  }
  return from
}

// Compare everyone's top card on one stat. Pure — the board uses it too.
export function compare(s, order, statId) {
  const pack = getPack(getter(s)('pack'))
  const stat = statOf(pack, statId)
  const plays = stillIn(s, order).map((p) => {
    const card = pileOf(s, p)[0]
    return { p, card, value: pack.cards[card].stats[statId] ?? null }
  })
  const best = Math.max(...plays.map((x) => strength(stat, x.value)))
  const top = plays.filter((x) => strength(stat, x.value) === best).map((x) => x.p)
  return { plays, winner: top.length === 1 ? top[0] : null, tied: top.length > 1 ? top : [] }
}

// The chooser picks a stat → everyone's top card is turned over.
export function pickStat(storage, who, statId, round) {
  const s = storage.get('statAttack')
  if (!s || s.get('phase') !== 'pick' || s.get('round') !== round || s.get('chooser') !== who) return false
  const pack = getPack(s.get('pack'))
  if (!statOf(pack, statId) || pileOf(s, who).length === 0) return false
  const order = readPlayerOrder(storage)
  const { plays, winner, tied } = compare(s, order, statId)
  s.set('result', { round, stat: statId, chooser: who, plays, winner, tied, potBefore: (s.get('pot') ?? []).length })
  s.set('phase', 'reveal')
  return true
}

// After the reveal: the winner takes everyone's top card (and the middle),
// or after a draw they all go in the middle. Then the next round, or game over.
export function finishRound(storage, round) {
  const s = storage.get('statAttack')
  if (!s || s.get('phase') !== 'reveal' || s.get('round') !== round) return false
  const res = s.get('result')
  const order = readPlayerOrder(storage)
  let pot = [...(s.get('pot') ?? [])]

  // Everyone's top card comes off their pile (the winner's own card first, then round the table).
  const played = [...res.plays].sort((a, b) => (a.p === res.winner ? -1 : b.p === res.winner ? 1 : 0)).map((x) => x.card)
  for (const { p } of res.plays) s.set(`pile:${p}`, pileOf(s, p).slice(1))

  let chooser = res.chooser
  if (res.winner) {
    s.set(`pile:${res.winner}`, [...pileOf(s, res.winner), ...played, ...pot])
    pot = []
    chooser = res.winner
  } else {
    pot = [...pot, ...played]
  }

  // Draw left only one player with cards? They scoop up the middle.
  // (Nobody at all? Very rare — the middle goes to whoever picked the stat.)
  let left = stillIn(s, order)
  if (pot.length && left.length <= 1) {
    const taker = left[0] ?? res.chooser
    s.set(`pile:${taker}`, [...pileOf(s, taker), ...pot])
    pot = []
    left = stillIn(s, order)
  }
  s.set('pot', pot)
  chooser = nextChooser(s, order, chooser)

  // Game over? Somebody has every card — or the rounds are up and one player is ahead.
  const limit = s.get('limit')
  let winner = left.length === 1 ? left[0] : null
  let endedBy = winner ? 'all' : null
  if (!winner && limit !== 'all' && round >= limit) {
    const counts = left.map((p) => pileOf(s, p).length)
    const most = Math.max(...counts)
    const leaders = left.filter((p) => pileOf(s, p).length === most)
    if (leaders.length === 1) { winner = leaders[0]; endedBy = 'rounds' } // tied? sudden death — play on
  }

  s.set('round', round + 1)
  s.set('chooser', chooser)
  storage.set('currentTurn', winner ? '' : chooser)
  if (winner) {
    s.set('winner', winner)
    s.set('endedBy', endedBy)
    s.set('phase', 'over')
  } else {
    s.set('phase', 'pick')
  }
  return true
}

// Is the game into sudden death (rounds are up but it's a tie at the top)?
export function suddenDeath(s) {
  const limit = getter(s)('limit')
  return limit !== 'all' && (getter(s)('round') ?? 0) > limit
}
