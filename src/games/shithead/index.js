import Board from './Board'
import { setupShithead, packsFor, moveFor, waitingFor } from './rules'
import stakes from './stakes'

export default {
  id: 'shithead',
  stakes,
  name: 'Shithead',
  emoji: '💩',
  Board,
  isOut: (root, p) => (root.shed?.finished ?? []).includes(p),
  deal: { all: true }, // deals 3 down + 3 up + 3 in hand itself
  setup: setupShithead,
  moveFor,
  waitingFor,
  lobbyHint: (n) => `${n} player${n === 1 ? '' : 's'} ${packsFor(n) > 1 ? ` · ${packsFor(n)} packs of cards` : ''} · don't be the last one holding cards!`,
  rules: {
    objective: 'Get rid of all your cards — hand, then face-up, then blind face-down. Last one holding cards is the Shithead!',
    howTo: [
      'Start by swapping your best cards up to your 3 face-up cards, then ready up.',
      'Play a card equal to or higher than the top of the pile (refill to 3 from the deck).',
      "Can't play? Pick up the whole pile and try again next turn.",
      '2 resets the pile · 3 is glass (invisible — play it on anything; the card below still counts) · 10 burns the pile (go again) · four-of-a-kind burns it too.',
      'A 7 forces the next player to play a 7 or lower — you can\'t even drop a 10 on a 7!',
      'When your hand and deck are gone, play your face-up cards, then flip the blind ones.',
    ],
    win: 'Everyone races to empty out — the last player still holding cards loses!',
  },
}
