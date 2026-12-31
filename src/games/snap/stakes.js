import { payTo, tallyOf, seatsOf, handOf } from '../../engine/stakes'
import { plural } from '../../lib/text'

// 👏 Everyone antes; every mis-snap costs extra. The winner takes it all.
export default {
  summary: ['Everyone puts 5 points in the pot — the winner takes it', 'Every MIS-SNAP adds 1 more point to the pot'],
  settle(root) {
    const all = seatsOf(root)
    const stillIn = all.filter((p) => handOf(root, p).length > 0)
    if (all.length < 2 || stillIn.length !== 1 || (root.discardPile ?? []).length > 0) return null
    const winner = stillIn[0]
    const lines = []
    const points = payTo(winner, all, (p) => {
      const miss = tallyOf(root, `miss:${p}`)
      if (miss) lines.push(`${p}: ${plural(miss, 'mis-snap')}`)
      return 5 + miss
    })
    return { points, lines }
  },
}
