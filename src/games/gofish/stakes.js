import { payTo, seatsOf } from '../../engine/stakes'
import { plural } from '../../lib/text'

// 🎣 Books are money: you win (or pay) the difference in books with every
// other player, and the top fisher gets a bonus.
export default {
  summary: ['Against each other player: win 1 point for every book you have more than them (pay 1 for every book fewer)', 'Most books (no tie): +2 from everyone'],
  settle(root) {
    const all = seatsOf(root)
    const books = Object.fromEntries(all.map((p) => [p, (root.books?.[p] ?? []).length]))
    const total = Object.values(books).reduce((a, b) => a + b, 0)
    if (all.length < 2 || total < 13) return null
    const points = Object.fromEntries(all.map((p) => [p, all.length * books[p] - total]))
    const best = Math.max(...Object.values(books))
    const top = all.filter((p) => books[p] === best)
    const lines = all.map((p) => `${p}: ${plural(books[p], 'book')}`)
    if (top.length === 1) {
      const bonus = payTo(top[0], all, () => 2)
      for (const p of all) points[p] += bonus[p]
      lines.push(`🏆 ${top[0]} has the most books: +2 each`)
    }
    return { points, lines }
  },
}
