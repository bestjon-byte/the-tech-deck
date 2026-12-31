import Board from './Board'
import { setupSevens, moveFor } from './rules'
import stakes from './stakes'

export default {
  id: 'sevens',
  stakes,
  name: 'Sevens',
  emoji: '🔢',
  Board,
  deal: { all: true },
  setup: setupSevens,
  moveFor,
  lobbyHint: () => 'Play the 7s, then build up and down each suit · pass if you\'re stuck',
  rules: {
    objective: 'Be the first to play all your cards onto the table.',
    howTo: [
      "The 7 of each suit starts that suit's row.",
      'Add cards next to a row: 8, 9, 10… going up, or 6, 5, 4… going down.',
      'If you have no card you can play, you must Pass.',
    ],
    win: 'The first player to empty their hand wins!',
  },
}
