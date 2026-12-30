import Board from './Board'
import { handOf } from '../../engine/stakes'
import { setupOldMaid, moveFor } from './rules'
import stakes from './stakes'

export default {
  id: 'oldmaid',
  stakes,
  name: 'Old Maid',
  emoji: '🙅',
  Board,
  isOut: (root, p) => handOf(root, p).length === 0,
  deal: { all: true },
  setup: setupOldMaid,
  moveFor,
  lobbyHint: () => 'Throw away pairs · take a hidden card from the next player · avoid the lonely Queen',
  rules: {
    objective: "Don't get stuck holding the lonely Queen at the end.",
    howTo: [
      'Any pairs in your hand are thrown away automatically.',
      'On your turn, take one hidden card from the next player.',
      "If it matches a card you have, that pair is thrown away too.",
      "Empty your hand and you're safe!",
    ],
    win: 'Whoever is left holding the single Queen (the Old Maid) loses — everyone else wins!',
  },
}
