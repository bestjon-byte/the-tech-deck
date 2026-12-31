import { payTo, seatsOf, handOf } from '../../engine/stakes'
import { plural } from '../../lib/text'

// 2️⃣ Classic Big Two: losers pay per card they're still holding when the
// winner goes out — doubled for a big hand, tripled if you never played.
export default {
  summary: [
    'Everyone pays the winner 1 point per card left in their hand',
    '10+ cards left: ×2 · never played a card: ×3',
    'Caught holding a 2: ×2 on top!',
  ],
  settle(root) {
    const bt = root.bigTwo ?? {}
    const finished = bt.finished ?? []
    const all = seatsOf(root)
    if (all.length < 2 || all.filter((p) => !finished.includes(p)).length > 1) return null
    const winner = finished[0]
    const left = bt.leftAtWin ?? {}
    const full = all.length === 4 ? 13 : 17
    const lines = []
    const points = payTo(winner, all, (p) => {
      const { n = handOf(root, p).length, twos = 0 } = left[p] ?? {}
      let mult = n >= full ? 3 : n >= 10 ? 2 : 1
      if (twos > 0) mult *= 2
      const why = [n >= full ? '×3 never played' : n >= 10 ? '×2 (10+)' : '', twos > 0 ? '×2 holding a 2' : ''].filter(Boolean).join(' ')
      lines.push(`${p}: ${plural(n, 'card')}${why ? ` ${why}` : ''} = ${n * mult}`)
      return n * mult
    })
    return { points, lines }
  },
}
