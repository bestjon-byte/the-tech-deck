import { newRoomStorage } from '../../src/lib/roomStorage'
import { LiveList, LiveObject } from '../../src/liveblocks.config'
import { beginTurns } from '../../src/engine/turns'

// 'Q♥' → a card. The same card twice in one test needs an id of its own.
let next = 1000
export const card = (label) => ({ id: next++, label, red: '♥♦'.includes(label.slice(-1)) })
export const cards = (text) => text.split(' ').filter(Boolean).map(card)
export const labels = (list) => [...list].map((c) => c.label).join(' ')

// A table set out exactly how you want it:
//   table({ Sam: '7♥ 8♠', Jo: '2♣' }, { deck: '…', pile: '…' })   Sam goes first
export function table(hands, { deck = '', pile = '', ...more } = {}) {
  const st = new LiveObject(newRoomStorage())
  beginTurns(st, Object.keys(hands))
  for (const [p, h] of Object.entries(hands)) st.get('hands').set(p, cards(h))
  st.set('deck', new LiveList(cards(deck)))
  st.set('discardPile', new LiveList(cards(pile)))
  for (const [k, v] of Object.entries(more)) st.set(k, v)
  return st
}
export const hand = (st, p) => st.get('hands').get(p)
export const find = (st, p, label) => hand(st, p).find((c) => c.label === label).id
