import Board from './Board'
import { setupCrazyEights, moveFor } from './rules'
import stakes from './stakes'

export default {
  id: 'crazy8s',
  stakes,
  name: 'Crazy Eights',
  emoji: '🎵',
  Board,
  deal: { pickable: false, perPlayer: (n) => (n <= 2 ? 7 : 5) },
  setup: setupCrazyEights,
  moveFor,
  lobbyHint: () => 'Match the suit or number · 8s are wild · first to empty their hand wins',
  rules: {
    objective: 'Be the first to get rid of all your cards.',
    howTo: [
      'On your turn, play a card that matches the suit OR number of the top card.',
      "Can't play? Tap the deck to draw — that ends your turn.",
      '8s are wild — play one any time, then choose the next suit everyone must follow.',
    ],
    win: 'The first player with an empty hand wins!',
  },
}
