import { percentile } from '../packs'

// ── 🤖 Stat Attack bot ─────────────────────────────────────
// A bot only looks at its OWN top card (no peeking!). It scores each stat by
// how good that number is compared with the whole pack, then:
//   😈 Hard   — always picks its best stat
//   😎 Medium — usually its best, sometimes its second best
//   🙂 Easy   — half the time any stat at all (doesn't know its cars yet)
// The board also uses this (as Medium) to pick for a player whose phone has gone.

export function chooseStat({ pack, card, level = 'medium' }) {
  const ranked = pack.stats
    .map((s) => ({ id: s.id, score: percentile(pack, s.id, card.stats[s.id]) }))
    .sort((a, b) => b.score - a.score)
  if (level === 'easy' && Math.random() < 0.5) return ranked[Math.floor(Math.random() * ranked.length)].id
  if (level === 'medium' && ranked.length > 1 && Math.random() < 0.3) return ranked[1].id
  return ranked[0].id
}
