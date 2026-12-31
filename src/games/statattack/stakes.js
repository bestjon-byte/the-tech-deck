import { payTo, seatsOf } from '../../engine/stakes'

// ⚡ Stat Attack: everyone pays the winner.
export default {
  summary: ['Everyone pays the winner 3 points'],
  settle(root) {
    const sa = root.statAttack ?? {}
    if (sa.phase !== 'over' || !sa.winner) return null
    return { points: payTo(sa.winner, seatsOf(root), () => 3), lines: [`⚡ Everyone pays ${sa.winner} 3`] }
  },
}
