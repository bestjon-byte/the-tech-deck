import { shuffle } from '../../lib/cards'
import { dealToPlayers } from '../../engine/table'
import { beginTurns } from '../../engine/turns'

// ── Free Play: no rules, just what you can do with a pack of cards ──

export function setupFreePlay({ storage, playerIds, count }) {
  dealToPlayers(storage, playerIds, count)
  beginTurns(storage, playerIds) // so the TV knows who's playing…
  storage.set('currentTurn', '') // …but nobody has a turn
}

const give = (storage, id, card) => {
  const hands = storage.get('hands')
  hands.set(id, [...(hands.get(id) ?? []), card])
}

export function drawCard(storage, id) {
  const deck = storage.get('deck')
  if (deck.length === 0) return
  const card = deck.get(0)
  deck.delete(0)
  give(storage, id, card)
}

export function playCard(storage, id, cardId) {
  const hands = storage.get('hands')
  const hand = hands.get(id) ?? []
  const card = hand.find((c) => c.id === cardId)
  if (!card) return
  hands.set(id, hand.filter((c) => c.id !== cardId))
  storage.get('discardPile').insert(card, 0)
}

export function undoPlay(storage, id) {
  const discard = storage.get('discardPile')
  if (discard.length === 0) return
  const card = discard.get(0)
  discard.delete(0)
  give(storage, id, card)
}

export function shuffleDiscardIntoDeck(storage) {
  const deck = storage.get('deck')
  const discard = storage.get('discardPile')
  const cards = []
  while (discard.length > 1) { cards.push(discard.get(1)); discard.delete(1) }
  shuffle(cards).forEach((card) => deck.push(card))
}

// There are no turns here, so two people can grab the top card at the very same
// moment, and then both phones think they've got it. Is any card in two hands?
export function hasTwins(hands) {
  const ids = Object.values(hands ?? {}).flat().map((c) => c.id)
  return new Set(ids).size < ids.length
}

// The first one round the table keeps it; the other gets the next card instead.
export function fixTwins(storage, order) {
  const hands = storage.get('hands')
  const seen = new Set()
  for (const p of order) {
    const hand = hands.get(p) ?? []
    const mine = hand.filter((c) => !seen.has(c.id))
    mine.forEach((c) => seen.add(c.id))
    if (mine.length === hand.length) continue
    hands.set(p, mine)
    for (let n = hand.length - mine.length; n > 0; n--) drawCard(storage, p)
  }
}
