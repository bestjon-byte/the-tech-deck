import { payTo, seatsOf, handOf } from '../../engine/stakes'
import { rankOf } from '../../lib/cards'

// 🎵 Classic scoring: losers pay the winner for the cards stuck in their
// hand — and getting caught with an 8 really hurts.
export default {
  summary: ['Losers pay the winner 1 point per 10 card points left in their hand (rounded up)', 'Card points: 8 = 50 (ouch!), J/Q/K = 10, Ace = 1, others face value'],
  settle(root) {
    const all = seatsOf(root)
    const winner = all.find((p) => handOf(root, p).length === 0)
    if (!winner || all.length < 2) return null
    const cardPts = (c) => ({ '8': 50, J: 10, Q: 10, K: 10, A: 1 })[rankOf(c)] ?? Number(rankOf(c))
    const lines = []
    const points = payTo(winner, all, (p) => {
      const raw = handOf(root, p).reduce((s, c) => s + cardPts(c), 0)
      const n = Math.ceil(raw / 10)
      lines.push(`${p}: ${raw} card points = ${n}`)
      return n
    })
    return { points, lines }
  },
}
