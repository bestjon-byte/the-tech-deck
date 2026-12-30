import { SUITS, rankOf, suitOf, buildShuffledDeck, isRed, mostOf } from '../../lib/cards'
import { beginTurns } from '../../engine/turns'
import { clearAnnouncements, announce } from '../../engine/announce'

// ── Knockout Whist ─────────────────────────────────────────
// A trick-taking elimination game. Each round, everyone is dealt a hand and
// plays one card per trick (following the led suit if they can). The highest
// card of the led suit wins — unless someone trumps. Win at least one trick or
// you're knocked out; the very first player knocked out gets one "dog's life".
// Hands shrink by one card every round (7, 6, 5 … 1) and the last player
// standing wins. The winner of each round sees their new hand, then chooses
// trumps for it.

// Whist ranks the Ace HIGH, so it gets its own order (separate from cards.js,
// where Ace is low for sorting).
const WHIST_ORDER = { '2': 0, '3': 1, '4': 2, '5': 3, '6': 4, '7': 5, '8': 6, '9': 7, '10': 8, 'J': 9, 'Q': 10, 'K': 11, 'A': 12 }
export function cardValue(card) { return WHIST_ORDER[rankOf(card)] }

export const WHIST_SUITS = SUITS

// How many cards each player gets this round: 7 in round 1, then one fewer each
// round, down to a single card. With 8+ players one pack can't give everyone 7,
// so they start on fewer (and there's always a card left to flip for trumps).
export function cardsForRound(round, players) {
  const first = Math.min(7, Math.floor(51 / players))
  return Math.max(1, first + 1 - round)
}

// Deal a fresh hand to every alive player (players on a dog's life get a single
// card). Players who are out get an empty hand. When `flip` is true (round 1)
// the next card is turned up to set trumps. Returns { trumpCard, tricksWon }.
export function dealWhistRound(storage, { seating, alive, round, dogs, flip }) {
  const n = cardsForRound(round, seating.length)
  const deck = buildShuffledDeck()
  const hands = storage.get('hands')
  const tricksWon = {}
  let i = 0
  for (const p of seating) {
    if (!alive.includes(p)) { hands.set(p, []); continue }
    const count = dogs.includes(p) ? 1 : n
    hands.set(p, deck.slice(i, i + count))
    i += count
    tricksWon[p] = 0
  }
  let trumpCard = null
  if (flip && i < deck.length) { trumpCard = deck[i] }
  return { trumpCard, tricksWon }
}

// Set up a brand-new game: deal round 1 and flip a trump card.
export function setupKnockoutWhist({ storage, playerIds }) {
  const seating = [...playerIds]
  const { trumpCard, tricksWon } = dealWhistRound(storage, { seating, alive: seating, round: 1, dogs: [], flip: true })
  beginTurns(storage, seating)
  const whist = storage.get('whist')
  whist.set('seating', seating)
  whist.set('alive', seating)
  whist.set('round', 1)
  whist.set('trump', trumpCard ? suitOf(trumpCard) : '♠')
  whist.set('trumpCardLabel', trumpCard ? trumpCard.label : '')
  whist.set('phase', 'play')
  whist.set('trick', [])
  whist.set('leadSuit', '')
  whist.set('trickWinner', '')
  whist.set('trickSkips', []) // players (dogs) holding their card this trick
  whist.set('tricksWon', tricksWon)
  whist.set('dogs', []) // players currently on a dog's life (one card this round)
  whist.set('dogsUsed', []) // players who've already spent their one dog's life
  whist.set('leader', seating[0] ?? '')
  whist.set('trumpPicker', '')
  whist.set('lastResult', '')
  whist.set('champion', '')
  clearAnnouncements(storage)
}

// Is this card a legal play? When leading (no led suit yet) anything goes;
// otherwise you must follow the led suit if you hold it.
export function legalWhistPlay(card, hand, leadSuit) {
  if (!leadSuit) return true
  const hasLead = hand.some((c) => suitOf(c) === leadSuit)
  if (!hasLead) return true
  return suitOf(card) === leadSuit
}

// Who won the trick? Highest trump if any trumps were played, else the highest
// card of the led suit.
export function whistTrickWinner(trick, leadSuit, trump) {
  const pool = trick.filter((t) => suitOf(t) === trump)
  const contenders = pool.length ? pool : trick.filter((t) => suitOf(t) === leadSuit)
  let best = contenders[0]
  for (const t of contenders) if (cardValue(t) > cardValue(best)) best = t
  return best ? best.player : (trick[0] ? trick[0].player : '')
}

// The next player (in seating order, after `current`) who is alive, still holds
// cards, and hasn't already played into this trick. Null when the trick is done.
export function nextWhistActor(seating, alive, current, playedSet, hands) {
  const n = seating.length
  const idx = seating.indexOf(current)
  for (let step = 1; step <= n; step++) {
    const p = seating[(idx + step) % n]
    if (alive.includes(p) && !playedSet.has(p) && (hands.get(p) ?? []).length > 0) return p
  }
  return null
}

// After a trick, the winner leads the next one — unless they've run out of cards
// (a dog who just played their only card), in which case the lead moves on to
// the next alive player who still has cards.
export function nextLeaderAfter(seating, alive, from, hands) {
  if ((hands.get(from) ?? []).length > 0) return from
  const n = seating.length
  const idx = seating.indexOf(from)
  for (let step = 1; step <= n; step++) {
    const p = seating[(idx + step) % n]
    if (alive.includes(p) && (hands.get(p) ?? []).length > 0) return p
  }
  return from
}

// End-of-round bookkeeping: knock out anyone who won no tricks, hand out a
// dog's life to each newly knocked-out player who hasn't used theirs yet, work
// out who chooses trumps next (the player who won the most tricks), and either
// set up the next round or declare a champion.
export function endWhistRound(storage) {
  const whist = storage.get('whist')
  const alive = whist.get('alive') ?? []
  const seating = whist.get('seating') ?? []
  const tricksWon = whist.get('tricksWon') ?? {}
  const dogsUsed = [...(whist.get('dogsUsed') ?? [])]

  const survivors = alive.filter((p) => (tricksWon[p] ?? 0) > 0)
  const knocked = alive.filter((p) => (tricksWon[p] ?? 0) === 0)

  // Every player gets one dog's life over the game: the first time they'd be
  // knocked out and haven't spent theirs yet, they cling on with a single card.
  // (A player already on a dog's life is in dogsUsed, so they don't get another.)
  const newDogs = []
  for (const p of seating) {
    if (!knocked.includes(p)) continue
    if (dogsUsed.includes(p)) continue
    newDogs.push(p)
    dogsUsed.push(p)
  }

  let newAlive = [...survivors, ...newDogs]
  newAlive = seating.filter((p) => newAlive.includes(p))

  whist.set('alive', newAlive)
  whist.set('dogs', newDogs)
  whist.set('dogsUsed', dogsUsed)

  const out = knocked.filter((p) => !newAlive.includes(p))
  let msg = out.length ? `🪦 ${out.join(', ')} knocked out!` : 'Everyone survives!'
  if (newDogs.length) msg += ` ${newDogs.join(', ')} cling on with a dog's life 🐶`
  whist.set('lastResult', msg)

  if (newAlive.length <= 1) {
    whist.set('phase', 'gameOver')
    whist.set('champion', newAlive[0] ?? alive[0] ?? '')
    return
  }

  // Most tricks chooses trumps (ties broken by seating order).
  let picker = newAlive[0]
  let bestTricks = -1
  for (const p of seating) {
    if (!survivors.includes(p)) continue
    const t = tricksWon[p] ?? 0
    if (t > bestTricks) { bestTricks = t; picker = p }
  }
  // Deal the next hand now, so the picker can look at their cards before
  // choosing trumps (play starts once they've picked).
  const round = (whist.get('round') ?? 1) + 1
  const { tricksWon: freshTricks } = dealWhistRound(storage, { seating, alive: newAlive, round, dogs: newDogs, flip: false })
  whist.set('tricksWon', freshTricks)
  whist.set('trick', [])
  whist.set('leadSuit', '')
  whist.set('trickWinner', '')
  whist.set('trickSkips', [])
  whist.set('trumpCardLabel', '')
  whist.set('trumpPicker', picker)
  whist.set('round', round)
  whist.set('phase', 'pickTrump')
}

export function playCard(storage, { id, cardId }) {
  const w = storage.get('whist')
  if (w.get('phase') !== 'play') return
  if (w.get('trickWinner')) return // a completed trick is still being shown
  if (storage.get('currentTurn') !== id) return
  const handsObj = storage.get('hands')
  const hand = handsObj.get(id) ?? []
  const card = hand.find((c) => c.id === cardId)
  if (!card) return
  const leadSuit = w.get('leadSuit') || ''
  if (!legalWhistPlay(card, hand, leadSuit)) return

  handsObj.set(id, hand.filter((c) => c.id !== cardId))
  const trick = [...(w.get('trick') ?? []), { player: id, label: card.label, red: card.red }]
  w.set('trick', trick)
  const lead = leadSuit || suitOf(card)
  if (!leadSuit) w.set('leadSuit', lead)

  // ⚡ Trumping a trick you couldn't follow gets the lightning treatment.
  const trump = w.get('trump')
  const trumped = leadSuit && leadSuit !== trump && suitOf(card) === trump
  announce(storage, `${id} played ${card.label}${trumped ? ' — TRUMPED! ⚡' : ''}`, trumped
    ? { kind: 'slam', tone: 'electric', title: 'TRUMPED!', emoji: '⚡', cards: [card], sound: 'zap', shake: true, who: id, sub: `${id} played a trump!`, subMe: 'You played a trump!' }
    : null)

  const alive = w.get('alive') ?? []
  const skips = w.get('trickSkips') ?? []
  const skipSet = new Set(skips)
  const played = new Set(trick.map((t) => t.player))
  const complete = alive.every((p) => played.has(p) || (handsObj.get(p) ?? []).length === 0 || skipSet.has(p))
  if (complete) {
    w.set('trickWinner', whistTrickWinner(trick, lead, w.get('trump')))
  } else {
    const seating = w.get('seating') ?? []
    const next = nextWhistActor(seating, alive, id, new Set([...played, ...skips]), handsObj)
    if (next) storage.set('currentTurn', next)
  }
}

// The dog (on a dog's life) holds their single card, passing this trick to
// save it for a later one. They can hold any trick — but not start an empty
// one with nobody else to play, and if they never commit it they're knocked
// out at round's end.
export function holdCard(storage, { id }) {
  const w = storage.get('whist')
  if (w.get('phase') !== 'play') return
  if (w.get('trickWinner')) return
  if (storage.get('currentTurn') !== id) return
  if (!(w.get('dogs') ?? []).includes(id)) return
  const handsObj = storage.get('hands')
  const alive = w.get('alive') ?? []
  const seating = w.get('seating') ?? []
  const trick = w.get('trick') ?? []
  const skips = [...(w.get('trickSkips') ?? [])]
  const played = new Set(trick.map((t) => t.player))
  const otherActors = alive.filter((p) => p !== id && !played.has(p) && !skips.includes(p) && (handsObj.get(p) ?? []).length > 0)
  if (trick.length === 0 && otherActors.length === 0) return // nobody else to play — you must lay it down
  skips.push(id)
  w.set('trickSkips', skips)
  announce(storage, `🐶 ${id} saved their card`, { kind: 'bubble', at: id, text: '🐶 Saving it!' })
  const skipSet = new Set(skips)
  const complete = alive.every((p) => played.has(p) || (handsObj.get(p) ?? []).length === 0 || skipSet.has(p))
  if (complete) {
    w.set('trickWinner', whistTrickWinner(trick, w.get('leadSuit') || '', w.get('trump')))
  } else {
    const next = nextWhistActor(seating, alive, id, new Set([...played, ...skips]), handsObj)
    if (next) storage.set('currentTurn', next)
  }
}

// Which trick this is, so a phone with old news can't clear the next one by mistake.
export const trickId = (whist) => `${whist?.round}:${Object.values(whist?.tricksWon ?? {}).reduce((a, b) => a + b, 0)}`

// Completed tricks linger for a beat so everyone can see them, then the trick
// winner's client clears the table (one client only, so it happens once).
export function resolveTrick(storage, id) {
  const w = storage.get('whist')
  const winner = w.get('trickWinner')
  if (!winner || trickId(w.toJSON()) !== id) return
  const trickSize = (w.get('trick') ?? []).length
  const tricksWon = { ...(w.get('tricksWon') ?? {}) }
  tricksWon[winner] = (tricksWon[winner] ?? 0) + 1
  w.set('tricksWon', tricksWon)
  w.set('trick', [])
  w.set('leadSuit', '')
  w.set('trickWinner', '')
  w.set('trickSkips', [])
  w.set('leader', winner)

  const wonTrick = { kind: 'fly', from: '@pile', to: winner, count: trickSize }

  // The round is over once every regular player is out of cards. A dog that
  // never committed its held card simply wins no trick and drops out — there's
  // no free solo trick for it.
  const handsObj = storage.get('hands')
  const alive = w.get('alive') ?? []
  const dogs = w.get('dogs') ?? []
  const roundOver = alive.every((p) => dogs.includes(p) || (handsObj.get(p) ?? []).length === 0)
  if (roundOver) {
    endWhistRound(storage)
    const stillAlive = w.get('alive') ?? []
    const out = alive.filter((p) => !stillAlive.includes(p))
    const newDogs = w.get('dogs') ?? []
    let roundFx = null
    if (w.get('phase') === 'gameOver') roundFx = null // the winner screen takes over
    else if (out.length) roundFx = { kind: 'slam', tone: 'red', emoji: '🥊', title: 'KNOCKED OUT!', sub: out.join(' & '), sound: 'sad', shake: true, who: out.length === 1 ? out[0] : '', subMe: "That's you! 😭" }
    else if (newDogs.length) roundFx = { kind: 'slam', tone: 'gold', emoji: '🐶', title: "DOG'S LIFE!", sub: `${newDogs.join(' & ')} clings on with one card`, sound: 'pop' }
    announce(storage, `🏅 ${winner} won the trick. ${w.get('lastResult') ?? ''}`, roundFx ? [wonTrick, roundFx] : wonTrick)
    return
  }
  announce(storage, `🏅 ${winner} won the trick`, wonTrick)
  const seating = w.get('seating') ?? []
  storage.set('currentTurn', nextLeaderAfter(seating, alive, winner, handsObj))
}

export function pickTrump(storage, { id, suit }) {
  const w = storage.get('whist')
  if (w.get('phase') !== 'pickTrump') return
  if (w.get('trumpPicker') !== id) return
  // The hands were already dealt at the end of the last round (so the picker
  // could see theirs) — just set trumps and start play.
  const seating = w.get('seating') ?? []
  w.set('trump', suit)
  w.set('leader', id)
  w.set('phase', 'play')
  const order = storage.get('playerOrder')
  while (order.length > 0) order.delete(0)
  seating.forEach((p) => order.push(p))
  storage.set('currentTurn', id)
  announce(storage, `${id} chose ${suit} as trumps`, {
    kind: 'slam', tone: 'gold', title: 'TRUMPS!', emoji: suit, red: isRed(suit), sound: 'zap',
    who: id, sub: `${id} chose ${suit}`, subMe: `You chose ${suit}`,
  })
}

// Who we're waiting for: between rounds it's whoever picks trumps.
export function waitingFor(root) {
  if (root.whist?.phase === 'pickTrump') return root.whist.trumpPicker
  return root.whist?.trickWinner ? null : root.currentTurn
}

// 📵 A go for somebody whose phone has gone: trumps are their longest suit, and they
// play the lowest card they're allowed to.
export function moveFor(storage, id) {
  const w = storage.get('whist')
  const hand = storage.get('hands').get(id) ?? []
  if (w.get('phase') === 'pickTrump') return pickTrump(storage, { id, suit: mostOf(hand) })
  const ok = hand.filter((c) => legalWhistPlay(c, hand, w.get('leadSuit'))).sort((a, b) => cardValue(a) - cardValue(b))
  if (ok.length) playCard(storage, { id, cardId: ok[0].id })
}
