import Board from './Board'
import { setupKnockoutWhist, moveFor, waitingFor } from './rules'
import stakes from './stakes'

export default {
  id: 'knockout',
  stakes,
  name: 'Knockout Whist',
  emoji: '🎩',
  Board,
  isOut: (root, p) => Array.isArray(root.whist?.alive) && !root.whist.alive.includes(p),
  deal: { all: true }, // the game deals each round itself (hands shrink 7→1)
  setup: setupKnockoutWhist,
  moveFor,
  waitingFor,
  lobbyHint: (n) => `${n} player${n === 1 ? '' : 's'} · win a trick each round or you're out · last one standing wins`,
  rules: {
    objective: 'Win at least one trick every round to survive — be the last player left in.',
    howTo: [
      'Everyone gets 7 cards (fewer with 8+ players); the top of the deck is flipped to set trumps.',
      'Play one card per trick. You must follow the led suit if you can.',
      'Highest card of the led suit wins — unless someone plays a trump, which beats all.',
      "Win no tricks in a round and you're knocked out — but the first time it happens to you, you get a 'dog's life': one card you can save and play on whichever trick you fancy.",
      'Each round has one fewer card, and the round\'s top player picks the next trumps.',
    ],
    win: 'The last player left standing wins!',
  },
}
