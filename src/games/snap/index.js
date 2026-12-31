import Board from './Board'
import { handOf } from '../../engine/stakes'
import { setupSnap, moveFor } from './rules'
import stakes from './stakes'

export default {
  id: 'snap',
  stakes,
  name: 'Snap',
  emoji: '👏',
  Board,
  isOut: (root, p) => handOf(root, p).length === 0,
  deal: { all: true },
  setup: setupSnap,
  moveFor,
  lobbyHint: () => 'Flip cards to the middle · smash SNAP when two match · wrong call costs you 5 cards!',
  rules: {
    objective: 'Win all the cards by being fastest to spot a match.',
    howTo: [
      'Your cards stay face down. On your turn, tap Flip to turn your top card onto the middle.',
      'Watch the middle — when the top two cards are the same number, smash SNAP!',
      'Everyone who snaps gets their reaction time measured — after a 🥁 drumroll, the fastest wins the whole middle pile.',
      'No mashing! Snap when the cards DON\'T match and you lose 5 cards to the pile.',
      "Run out of cards and you're out.",
    ],
    win: 'The last player still holding cards wins!',
  },
}
