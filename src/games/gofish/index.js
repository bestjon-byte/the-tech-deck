import Board from './Board'
import { handOf } from '../../engine/stakes'
import { setupGoFish, moveFor } from './rules'
import stakes from './stakes'

export default {
  id: 'gofish',
  stakes,
  name: 'Go Fish',
  emoji: '🎣',
  Board,
  isOut: (root, p) => handOf(root, p).length === 0 && (root.deck ?? []).length === 0,
  deal: { pickable: false, perPlayer: (n) => (n <= 2 ? 7 : 5) },
  setup: setupGoFish,
  moveFor,
  lobbyHint: (n) => `${n <= 2 ? 7 : 5} cards each · ask for matching ranks · most books when all 13 are down wins`,
  rules: {
    objective: "Collect 'books' — all four cards of the same number (four Kings, four 7s…).",
    howTo: [
      "On your turn, tap a number you're holding, then tap a player to ask them for it.",
      'If they have any, you get them all — and you go again!',
      "If they don't, you 'Go Fish' and draw from the deck.",
      'Four of a kind are laid down automatically as a book.',
    ],
    win: 'When all 13 books are laid down, whoever collected the most wins!',
  },
}
