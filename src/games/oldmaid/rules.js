import { rankOf, buildShuffledDeck } from '../../lib/cards'
import { dealAll } from '../../engine/table'
import { beginTurns, advanceTurnWhile, getNextTurn, readPlayerOrder } from '../../engine/turns'
import { clearAnnouncements, announce } from '../../engine/announce'

// Set up Old Maid: remove one Queen (so it can never be paired — that's the
// "Old Maid"), deal the rest out, then everyone throws away the pairs they were
// dealt.
export function setupOldMaid({ storage, playerIds }) {
  const hands = storage.get('hands')
  const holders = () => playerIds.filter((p) => hands.get(p).length > 0)
  // Very rarely one player's left with every card straight away. Deal again.
  for (let tries = 0; tries < 50; tries++) {
    dealAll(storage, playerIds, buildShuffledDeck().filter((c) => c.label !== 'Q♣'))
    for (const p of playerIds) hands.set(p, extractPairs(hands.get(p)).newHand)
    if (holders().length > 1) break
  }
  beginTurns(storage, playerIds)
  storage.set('currentTurn', holders()[0])
  clearAnnouncements(storage)
}

// ── Old Maid rule: throw away pairs ────────────────────────
// Keep at most one card of each rank — every matching pair is discarded.
// Returns the hand with pairs removed and how many pairs went. The cards left stay
// in the order they were in: this used to put them in number order, so the Queen
// was always near the right and the left-hand card was always the safe one to take.
export function extractPairs(hand) {
  const byRank = {}
  for (const card of hand) {
    const r = rankOf(card)
    ;(byRank[r] = byRank[r] || []).push(card)
  }
  const newHand = hand.filter((c) => {
    const same = byRank[rankOf(c)]
    return same.length % 2 === 1 && c === same.at(-1) // keep the odd one
  })
  return { newHand, pairsRemoved: (hand.length - newHand.length) / 2 }
}

// Whoever sits after `fromId` in turn order and still has cards — the player
// you draw from in Old Maid.
export function nextHolder(order, fromId, hands) {
  let p = getNextTurn(order, fromId)
  for (let guard = 0; guard < order.length; guard++) {
    if ((hands[p] ?? []).length > 0) return p
    p = getNextTurn(order, p)
  }
  return null
}

export function takeCard(storage, { fromId, toId, index }) {
  if (storage.get('currentTurn') !== toId) return
  const handsObj = storage.get('hands')
  const fromHand = [...(handsObj.get(fromId) ?? [])]
  if (index < 0 || index >= fromHand.length) return
  const [taken] = fromHand.splice(index, 1)
  handsObj.set(fromId, fromHand)

  const toHand = handsObj.get(toId) ?? []
  const partner = toHand.find((c) => rankOf(c) === rankOf(taken))
  // It goes in anywhere, so whoever takes from you next can't guess which it is.
  const at = Math.floor(Math.random() * (toHand.length + 1))
  const { newHand, pairsRemoved } = extractPairs([...toHand.slice(0, at), taken, ...toHand.slice(at)])
  handsObj.set(toId, newHand)

  // Everyone sees a card fly across. A pair is shown off to the whole table;
  // a Queen is a secret — only the taker (😱) and the giver (😅) find out,
  // and SILENTLY (no sound, no buzz) so nobody nearby can hear who's got her.
  const fx = [{ kind: 'fly', from: fromId, to: toId }]
  if (pairsRemoved > 0 && partner) {
    fx.push({
      kind: 'slam', tone: 'green', title: 'PAIR!', sound: 'ding', cards: [partner, taken], burst: false,
      who: toId, sub: `${toId} threw away a pair`, subMe: 'Nice! Two less to worry about',
    })
  }
  if (rankOf(taken) === 'Q' && pairsRemoved === 0) {
    fx.push({ kind: 'slam', to: toId, tone: 'purple', emoji: '😱', title: 'UH OH…', sub: 'You just picked up a Queen!', sound: null, burst: false })
    fx.push({ kind: 'slam', to: fromId, tone: 'green', emoji: '😅', title: 'PHEW!', sub: `${toId} took your Queen!`, sound: null, burst: false })
  }
  announce(storage, pairsRemoved > 0
    ? `${toId} took ${taken.label} from ${fromId} — pair! 🎉`
    : `${toId} took a card from ${fromId}`, fx)

  // Pass to the next player who still holds cards.
  advanceTurnWhile(storage, toId, (pid) => (handsObj.get(pid) ?? []).length === 0)
}

// 📵 A go for somebody whose phone has gone: take any card.
export function moveFor(storage, id) {
  const hands = storage.get('hands')
  const fromId = nextHolder(readPlayerOrder(storage), id, hands.toJSON())
  if (fromId) takeCard(storage, { fromId, toId: id, index: Math.floor(Math.random() * hands.get(fromId).length) })
}
