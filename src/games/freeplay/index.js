import Board from './Board'
import { dealToPlayers } from '../../engine/table'

export default {
  id: 'freeplay',
  minPlayers: 1, // every other game needs 2 unless it says otherwise
  name: 'Free Play',
  emoji: '🃏',
  Board,
  deal: { pickable: true, default: 5, min: 1, max: 13 },
  setup({ storage, playerIds, count }) {
    dealToPlayers(storage, playerIds, count)
  },
  rules: {
    objective: 'A normal deck of cards to play however you like — no rules built in!',
    howTo: [
      'Tap the deck to draw a card into your hand.',
      'Tap a card in your hand to play it to the middle.',
      'Use Undo to take back the top card, Shuffle to mix the pile back in, and Sort to tidy your hand.',
    ],
    win: "There's no winner — use it to play any real-life card game you like!",
  },
}
