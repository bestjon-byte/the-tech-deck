import { tallyStake } from '../../engine/stakes'
import { SUITS, VALUES, rankOf, suitOf } from '../../lib/cards'
import { dealAll } from '../../engine/table'
import { beginTurns, advanceTurn } from '../../engine/turns'
import { clearAnnouncements, announce } from '../../engine/announce'

// Set up Sevens: deal the whole deck out and start turns. The table (the
// discard pile) starts empty — someone has to play a 7 first.
export function setupSevens({ storage, playerIds }) {
  dealAll(storage, playerIds)
  beginTurns(storage, playerIds)
  clearAnnouncements(storage)
}

const ORDER = Object.fromEntries(VALUES.map((v, i) => [v, i]))
const SEVEN = ORDER['7']

// Work out, for each suit, the lowest and highest card value currently on the
// table. Returns e.g. { '♥': { min: 4, max: 9 }, ... } using value positions
// (A=0 … K=12). A suit with no entry hasn't been started yet.
export function suitRanges(tableauCards) {
  const ranges = {}
  for (const card of tableauCards) {
    const s = suitOf(card)
    const o = ORDER[rankOf(card)]
    if (!ranges[s]) ranges[s] = { min: o, max: o }
    else {
      ranges[s].min = Math.min(ranges[s].min, o)
      ranges[s].max = Math.max(ranges[s].max, o)
    }
  }
  return ranges
}

// Can this card be played onto the table right now?
//  • A 7 starts its suit.
//  • Otherwise it must sit right next to its suit's current run (one above the
//    top card, or one below the bottom card).
export function canPlay(card, ranges) {
  const o = ORDER[rankOf(card)]
  const r = ranges[suitOf(card)]
  if (!r) return o === SEVEN
  return o === r.min - 1 || o === r.max + 1
}

// Does this player have any legal move? If not, they must pass.
export function hasAnyMove(hand, ranges) {
  return hand.some((card) => canPlay(card, ranges))
}

// The suits in display order, handy for laying out the four rows.
export const SUIT_ROWS = SUITS

export function playCard(storage, { id, cardId }) {
  if (storage.get('currentTurn') !== id) return
  const handsObj = storage.get('hands')
  const hand = handsObj.get(id) ?? []
  const card = hand.find((c) => c.id === cardId)
  if (!card) return
  if (!canPlay(card, suitRanges(readTable(storage)))) return

  handsObj.set(id, hand.filter((c) => c.id !== cardId))
  storage.get('discardPile').push(card)
  const left = (handsObj.get(id) ?? []).length
  const suit = suitOf(card)
  const rowDone = readTable(storage).filter((c) => suitOf(c) === suit).length === 13
  let fx = null
  if (rowDone) {
    fx = { kind: 'slam', tone: 'gold', emoji: suit, red: card.red, title: 'ROW COMPLETE!', sub: `${id} finished the ${suit} row`, who: id, subMe: `You finished the ${suit} row!`, sound: 'ding' }
  } else if (left === 1) {
    fx = { kind: 'bubble', at: id, text: '☝️ Last card!' }
  }
  announce(storage, `${id} played ${card.label}`, fx)
  if (left > 0) advanceTurn(storage, id)
}

// Pass — only allowed when you really can't move. useAutoPass calls this
// for you after a short countdown.
export function pass(storage, id) {
  if (storage.get('currentTurn') !== id) return
  const hand = storage.get('hands').get(id) ?? []
  if (hand.length === 0 || hasAnyMove(hand, suitRanges(readTable(storage)))) return
  tallyStake(storage, `pass:${id}`) // 💰 a pass puts a point in the pot when playing for chips
  announce(storage, `${id} couldn't play and passed`, { kind: 'bubble', at: id, text: '😶 Pass' })
  advanceTurn(storage, id)
}

export const readTable = (storage) => {
  const table = storage.get('discardPile')
  const all = []
  for (let i = 0; i < table.length; i++) all.push(table.get(i))
  return all
}

// 📵 A go for somebody whose phone has gone.
export function moveFor(storage, id) {
  const ranges = suitRanges(readTable(storage))
  const card = (storage.get('hands').get(id) ?? []).find((c) => canPlay(c, ranges))
  if (card) playCard(storage, { id, cardId: card.id })
  else pass(storage, id)
}
