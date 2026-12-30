import { rankOf, suitOf, isRed, shuffle, mostOf } from '../../lib/cards'
import { dealToPlayers } from '../../engine/table'
import { beginTurns, advanceTurn } from '../../engine/turns'
import { clearAnnouncements, announce } from '../../engine/announce'

// Set up Crazy Eights: deal hands, flip one starter card onto the discard pile,
// start turns, and clear the chosen-suit + message state.
export function setupCrazyEights({ storage, playerIds, count }) {
  dealToPlayers(storage, playerIds, count)
  beginTurns(storage, playerIds)
  const deck = storage.get('deck')
  const discard = storage.get('discardPile')
  if (deck.length > 0) {
    const starter = deck.get(0)
    deck.delete(0)
    discard.insert(starter, 0)
  }
  storage.set('declaredSuit', '')
  clearAnnouncements(storage)
}

// ── Crazy Eights rule: can this card be played? ────────────
// You may play a card if it matches the top card's rank or suit. 8s are wild
// and can always be played. After an 8, `declaredSuit` is the suit the player
// chose, so the next card must match that instead of the 8's printed suit.
export function isPlayable(card, topCard, declaredSuit) {
  if (!topCard) return true
  if (rankOf(card) === '8') return true
  const suitToMatch = declaredSuit || suitOf(topCard)
  return rankOf(card) === rankOf(topCard) || suitOf(card) === suitToMatch
}

// Draw one card (shuffling the discards back in if the deck's run out), then
// the turn passes. Used by the Draw button AND by auto-draw.
export function doDraw(storage, id, why) {
  const deckList = storage.get('deck')
  const discard = storage.get('discardPile')
  // Out of cards? Shuffle the discard pile (except the top) back into the deck.
  if (deckList.length === 0 && discard.length > 1) {
    const recycled = []
    for (let i = 1; i < discard.length; i++) recycled.push(discard.get(i))
    while (discard.length > 1) discard.delete(1)
    shuffle(recycled).forEach((c) => deckList.push(c))
  }
  const handsObj = storage.get('hands')
  if (deckList.length > 0) {
    const card = deckList.get(0)
    deckList.delete(0)
    handsObj.set(id, [...(handsObj.get(id) ?? []), card])
    announce(storage, `${id} ${why ? `${why} and ` : ''}drew a card`, { kind: 'fly', from: '@deck', to: id })
  } else {
    announce(storage, `${id} couldn't move and passed`, { kind: 'bubble', at: id, text: '😶 Pass' })
  }
  advanceTurn(storage, id)
}

export function playCard(storage, { id, cardId, chosenSuit }) {
  if (storage.get('currentTurn') !== id) return
  const handsObj = storage.get('hands')
  const discard = storage.get('discardPile')
  const hand = handsObj.get(id) ?? []
  const card = hand.find((c) => c.id === cardId)
  const top = discard.length > 0 ? discard.get(0) : null
  const declared = storage.get('declaredSuit') ?? ''
  if (!card || !isPlayable(card, top, declared)) return

  handsObj.set(id, hand.filter((c) => c.id !== cardId))
  discard.insert(card, 0)
  const isEight = rankOf(card) === '8'
  const suit = isEight ? (chosenSuit || suitOf(card)) : ''
  storage.set('declaredSuit', suit)

  const left = (handsObj.get(id) ?? []).length
  const fx = []
  if (isEight) {
    fx.push({
      kind: 'slam', tone: 'rainbow', title: 'CRAZY 8!', emoji: suit, red: isRed(suit), sound: 'zap',
      who: id, sub: `${id} changed the suit to ${suit}`, subMe: `You changed the suit to ${suit}`,
    })
  }
  if (left === 1) {
    fx.push(isEight
      ? { kind: 'bubble', at: id, text: '☝️ Last card!' }
      : { kind: 'slam', tone: 'red', title: 'LAST CARD!', emoji: '☝️', burst: false, who: id, sub: `${id} has one card left!`, subMe: 'One more and you win!' })
  }
  announce(storage, `${id} played ${card.label}${isEight ? ` and changed the suit to ${suit}` : ''}`, fx.length ? fx : null)

  // The win is detected in the board; only pass the turn if cards remain.
  if (left > 0) advanceTurn(storage, id)
}

export function drawCard(storage, id) {
  if (storage.get('currentTurn') !== id) return
  doDraw(storage, id)
}

// ⏭ No card you can play? You'd have to draw anyway — so it happens by itself.
export function autoDraw(storage, id) {
  if (storage.get('currentTurn') !== id) return
  const discard = storage.get('discardPile')
  const top = discard.length > 0 ? discard.get(0) : null
  const declared = storage.get('declaredSuit') ?? ''
  const hand = storage.get('hands').get(id) ?? []
  if (hand.length === 0 || hand.some((c) => isPlayable(c, top, declared))) return
  doDraw(storage, id, 'had no match')
}

// 📵 A go for somebody whose phone has gone: play what they can, keeping 8s for last.
export function moveFor(storage, id) {
  const hand = storage.get('hands').get(id) ?? []
  const ok = hand.filter((c) => isPlayable(c, storage.get('discardPile').get(0), storage.get('declaredSuit')))
  const card = ok.find((c) => rankOf(c) !== '8') ?? ok[0]
  if (card) playCard(storage, { id, cardId: card.id, chosenSuit: mostOf(hand.filter((c) => c !== card)) })
  else drawCard(storage, id)
}
