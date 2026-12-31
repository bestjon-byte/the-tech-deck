import { dealToPlayers } from '../../engine/table'
import { announce, clearAnnouncements } from '../../engine/announce'
import { advanceTurn, beginTurns, readPlayerOrder } from '../../engine/turns'
import { rankOf } from '../../lib/cards'

// ── Go Fish rule: completing a "book" ──────────────────────
// A book is all four cards of one rank (four Kings, four 7s...). When a hand
// contains a full set, those cards leave the hand and the rank is "laid down".
// Returns the hand with any books removed, plus the ranks that were completed.
export function extractBooks(hand) {
  const counts = {}
  for (const card of hand) {
    const rank = rankOf(card)
    counts[rank] = (counts[rank] || 0) + 1
  }
  const bookRanks = Object.entries(counts).filter(([, n]) => n === 4).map(([r]) => r)
  return {
    newHand: hand.filter((c) => !bookRanks.includes(rankOf(c))),
    bookRanks,
  }
}

// Ask another player for a rank — the heart of Go Fish.
export function askForRank(storage, { askerId, targetId, rank }) {
  if (storage.get('currentTurn') !== askerId) return
  const handsObj = storage.get('hands')
  const booksObj = storage.get('books')
  const deckList = storage.get('deck')

  const askerHand = handsObj.get(askerId) ?? []
  if (!askerHand.some((c) => rankOf(c) === rank)) return // you must hold the rank you ask for
  const targetHand = handsObj.get(targetId) ?? []
  const matching = targetHand.filter((c) => rankOf(c) === rank)
  let goAgain = false
  let msg
  let result
  let newBooks = []

  if (matching.length > 0) {
    // Target had the cards — they come across to the asker.
    handsObj.set(targetId, targetHand.filter((c) => rankOf(c) !== rank))
    const { newHand, bookRanks } = extractBooks([...askerHand, ...matching])
    handsObj.set(askerId, newHand)
    newBooks = bookRanks
    msg = bookRanks.length > 0
      ? `${askerId} got ${matching.length} ${rank}(s) from ${targetId} and laid down a book! 📚`
      : `${askerId} got ${matching.length} ${rank}(s) from ${targetId}! Go again ↩`
    result = 'got'
    goAgain = true
  } else if (deckList.length > 0) {
    // Go Fish — draw from the deck.
    const drawnCard = deckList.get(0)
    deckList.delete(0)
    const { newHand, bookRanks } = extractBooks([...askerHand, drawnCard])
    handsObj.set(askerId, newHand)
    newBooks = bookRanks
    if (rankOf(drawnCard) === rank) {
      goAgain = true
      result = 'lucky'
      msg = `${askerId} asked for ${rank}s — Go Fish! But drew a ${rank}! Go again! 🎣`
    } else {
      result = 'fish'
      msg = `${askerId} asked ${targetId} for ${rank}s — Go Fish! 🎣`
    }
  } else {
    result = 'empty'
    msg = `${askerId} asked ${targetId} for ${rank}s — Go Fish! Deck is empty. 🎣`
  }
  if (newBooks.length > 0) booksObj.set(askerId, [...(booksObj.get(askerId) ?? []), ...newBooks])

  announce(storage, msg, {
    kind: 'ask', asker: askerId, target: targetId, rank, result, books: newBooks,
    cards: matching.map(({ id, label, red }) => ({ id, label, red })),
  })

  if (!goAgain) advanceTurn(storage, askerId)
}

// ⏭ Out of cards on your turn? Draw one from the pond — or, if the pond is
// empty too, the turn passes. Happens by itself (see useAutoPass below).
export function emptyHandMove(storage, playerId) {
  if (storage.get('currentTurn') !== playerId) return
  const handsObj = storage.get('hands')
  if ((handsObj.get(playerId) ?? []).length > 0) return
  const deckList = storage.get('deck')
  if (deckList.length === 0) {
    announce(storage, `${playerId} has no cards left — turn passes`)
    advanceTurn(storage, playerId)
    return
  }
  const drawnCard = deckList.get(0)
  deckList.delete(0)
  const booksObj = storage.get('books')
  const { newHand, bookRanks } = extractBooks([drawnCard])
  handsObj.set(playerId, newHand)
  if (bookRanks.length > 0) booksObj.set(playerId, [...(booksObj.get(playerId) ?? []), ...bookRanks])
  announce(storage, `${playerId} ran out of cards and fished one from the pond 🎣`, { kind: 'fly', from: '@pond', to: playerId })
}

// Deal everyone in.
export function setupGoFish({ storage, playerIds, count }) {
  dealToPlayers(storage, playerIds, count)
  beginTurns(storage, playerIds)
  // Dealt all four of a number? Lay that book down straight away, so the
  // book counts are right from the very first turn.
  const handsObj = storage.get('hands')
  const booksObj = storage.get('books')
  for (const pid of playerIds) {
    const { newHand, bookRanks } = extractBooks(handsObj.get(pid) ?? [])
    handsObj.set(pid, newHand)
    booksObj.set(pid, bookRanks)
  }
  clearAnnouncements(storage)
}

const anyOf = (list) => list[Math.floor(Math.random() * list.length)]

// 📵 A go for somebody whose phone has gone: ask anyone for anything they hold.
export function moveFor(storage, id) {
  const hands = storage.get('hands')
  const mine = hands.get(id) ?? []
  if (mine.length === 0) return emptyHandMove(storage, id)
  const others = readPlayerOrder(storage).filter((p) => p !== id)
  const withCards = others.filter((p) => (hands.get(p) ?? []).length > 0)
  askForRank(storage, { askerId: id, targetId: anyOf(withCards.length ? withCards : others), rank: rankOf(anyOf(mine)) })
}
