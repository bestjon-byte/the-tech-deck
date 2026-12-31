import { seatsOf, handOf } from '../../engine/stakes'

// 🙅 Whoever's left holding the Old Maid pays everyone.
export default {
  summary: ['Whoever ends up with the Old Maid pays every other player 3 points'],
  settle(root) {
    const all = seatsOf(root)
    const total = all.reduce((s, p) => s + handOf(root, p).length, 0)
    if (all.length < 2 || total > 1) return null
    const loser = all.find((p) => handOf(root, p).length === 1)
    if (!loser) return { points: {}, lines: ['Nobody got stuck — no chips change hands'] }
    const points = { [loser]: 0 }
    for (const p of all) if (p !== loser) { points[p] = 3; points[loser] -= 3 }
    return { points, lines: [`👵 ${loser} pays 3 to everyone`] }
  },
}
