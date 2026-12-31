import { payTo, seatsOf } from '../../engine/stakes'

// 🎩 Everyone antes; the champion takes the pot. Won it after being on a
// dog's life? Everyone pays a comeback bonus.
export default {
  summary: ['Everyone puts 3 points in the pot — the champion takes it', "Champion who came back from a dog's life 🐶: +2 from everyone"],
  settle(root) {
    const w = root.whist ?? {}
    if (w.phase !== 'gameOver' || !w.champion) return null
    const comeback = (w.dogsUsed ?? []).includes(w.champion)
    const points = payTo(w.champion, seatsOf(root), () => (comeback ? 5 : 3))
    return { points, lines: [comeback ? `🐶 ${w.champion} came back from a dog's life! 5 each` : `🎩 ${w.champion} takes the pot: 3 each`] }
  },
}
