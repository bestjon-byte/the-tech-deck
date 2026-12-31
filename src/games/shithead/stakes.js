import { seatsOf } from '../../engine/stakes'

// 💩 The Shithead pays everyone — and pays the first player out extra.
export default {
  summary: ['The Shithead pays every other player 2 points', '…and pays the first player out 3 more'],
  settle(root) {
    const sh = root.shed ?? {}
    const finished = sh.finished ?? []
    const all = seatsOf(root)
    const left = all.filter((p) => !finished.includes(p))
    if (sh.phase !== 'play' || all.length < 2 || left.length !== 1) return null
    const loser = left[0]
    const points = { [loser]: 0 }
    for (const p of all) {
      if (p === loser) continue
      const n = p === finished[0] ? 5 : 2
      points[p] = n
      points[loser] -= n
    }
    return { points, lines: [`💩 ${loser} pays ${finished[0]} 5 and everyone else 2`] }
  },
}
