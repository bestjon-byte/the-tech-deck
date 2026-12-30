// ── The card table: clearing it and dealing ─────────────────
//
// Called from a game's setup, inside a mutation.

import { LiveObject } from '../liveblocks.config'
import { buildShuffledDeck } from '../lib/cards'
import { clearAnnouncements } from './announce'
import { resetWatch } from './spectate'

// Clear the table back to empty. Run this first when (re)starting a game.
export function resetTable(storage) {
  const deck = storage.get('deck')
  const discard = storage.get('discardPile')
  const order = storage.get('playerOrder')
  while (deck.length > 0) deck.delete(0)
  while (discard.length > 0) discard.delete(0)
  while (order.length > 0) order.delete(0)
  storage.set('paused', null)
  clearAnnouncements(storage) // no leftover message or effect from the last game
  storage.set('cover', new LiveObject({}))
  resetWatch(storage) // nobody's still watching anybody from last game
}

// Deal `count` cards to each player. Whatever is left becomes the draw pile.
// Pass your own `deck` to deal from a custom set of cards (defaults to a fresh
// shuffled 52). If there aren't enough cards to go round, everyone gets fewer:
// it's never uneven.
export function dealToPlayers(storage, playerIds, count, deck = buildShuffledDeck()) {
  const deckList = storage.get('deck')
  const hands = storage.get('hands')
  const each = Math.min(count, Math.floor(deck.length / playerIds.length))
  let i = 0
  for (const playerId of playerIds) {
    hands.set(String(playerId), deck.slice(i, i + each))
    i += each
  }
  deck.slice(i).forEach((card) => deckList.push(card))
}

// Deal the WHOLE deck out, one card at a time, round-robin. Nothing is left in
// the draw pile — used by games where everyone holds a stack (Snap, Sevens...).
export function dealAll(storage, playerIds, deck = buildShuffledDeck()) {
  const hands = storage.get('hands')
  const piles = playerIds.map(() => [])
  deck.forEach((card, i) => piles[i % playerIds.length].push(card))
  playerIds.forEach((id, i) => hands.set(String(id), piles[i]))
}
