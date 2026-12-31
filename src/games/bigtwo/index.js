import Board from './Board'
import { botMove } from './bot'
import { setupBigTwo } from './rules'
import stakes from './stakes'

export default {
  id: 'bigtwo',
  stakes,
  name: 'Big Two',
  emoji: '2️⃣',
  Board,
  isOut: (root, p) => (root.bigTwo?.finished ?? []).includes(p),
  deal: { all: true }, // deals a fixed hand size: 13 each for 4 players, 17 each for 2 or 3
  setup: setupBigTwo,
  moveFor: botMove, // an away player goes like a 😎 medium bot
  bots: { max: 4 }, // 🤖 computer players allowed, up to 4 players in total
  maxPlayers: 4, // 13 or 17 cards each only works for 2–4
  lobbyHint: (n) => {
    if (n > 4) return `${n} players — Big Two is for 2–4`
    const size = n === 4 ? 13 : 17
    const opener = n === 3 ? '3♦ sits out — first player leads' : 'whoever holds the 3♦ leads first'
    return `${n} player${n === 1 ? '' : 's'} · ${size} cards each · ${opener}`
  },
  rules: {
    objective: 'Be the first to play every card in your hand.',
    howTo: [
      'Whoever holds the 3♦ leads first, and their opening play must include it.',
      'Play a single, a pair, a triple, or any 5-card poker hand (straight, flush, full house, four-of-a-kind, straight flush).',
      'Each turn you must beat the last play with a bigger one of the SAME size — or Pass.',
      'Ranks run 3 (lowest) up to King, Ace, then 2 (highest) · suits break ties: ♦ < ♣ < ♥ < ♠.',
      'Once everyone else has passed, the table clears and you lead again with anything.',
    ],
    win: 'The first player to empty their hand wins! Play carries on to rank everyone else.',
  },
}
