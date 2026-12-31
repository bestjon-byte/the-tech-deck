import { payTo, tallyOf, seatsOf, handOf } from '../../engine/stakes'
import { plural } from '../../lib/text'

// 🔢 Fan Tan rules: every pass costs a chip into the pot, and losers pay
// the winner for each card they're still holding.
export default {
  summary: ['Every time you pass, 1 point goes in the pot', 'Winner takes the pot + 1 point per card everyone has left'],
  settle(root) {
    const all = seatsOf(root)
    const winner = all.find((p) => handOf(root, p).length === 0)
    if (!winner || all.length < 2) return null
    const lines = []
    const points = payTo(winner, all, (p) => {
      const n = handOf(root, p).length
      const passes = tallyOf(root, `pass:${p}`)
      lines.push(`${p}: ${plural(n, 'card')} + ${passes} pass${passes === 1 ? '' : 'es'} = ${n + passes}`)
      return n + passes
    })
    return { points, lines }
  },
}
