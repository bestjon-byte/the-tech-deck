import { payTo, seatsOf, handOf } from '../../engine/stakes'
import { plural } from '../../lib/text'
import { cardPoints } from './rules'

// 🖤 Losers pay the winner for every card stuck in their hand — magic cards
// cost more, and getting caught with a Black Jack really hurts.
export default {
  summary: ['Losers pay the winner 1 point per card left in their hand', 'Magic cards (2, 3, 7, 8, Red Jack, Ace) = 2 · Black Jack = 5'],
  settle(root) {
    const all = seatsOf(root)
    const winner = all.find((p) => handOf(root, p).length === 0)
    if (!winner || all.length < 2) return null
    const lines = []
    const points = payTo(winner, all, (p) => {
      const hand = handOf(root, p)
      const n = hand.reduce((s, c) => s + cardPoints(c), 0)
      lines.push(`${p}: ${plural(hand.length, 'card')} = ${n}`)
      return n
    })
    return { points, lines }
  },
}
