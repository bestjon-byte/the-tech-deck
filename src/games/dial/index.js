import Board from './Board'
import { setupDial, DEFAULT_DIAL, BANDS } from './rules'

export default {
  id: 'dial',
  kind: 'talk',
  name: 'Dial It In',
  emoji: '🎯',
  Board,
  deal: { all: true }, // no cards
  setup: setupDial,
  minPlayers: 2,
  lobbyHint: (n) => n < 2
    ? 'Dial It In needs at least 2 players'
    : `${n} players · everyone takes turns giving the clue · works great for all ages`,
  options: [
    {
      id: 'laps', label: 'Clues each', default: DEFAULT_DIAL.laps,
      choices: [1, 2, 3].map((n) => ({ value: n, label: String(n) })),
    },
  ],
  rules: {
    objective: "Read each other's minds! Get your needle as close as you can to the secret spot on the scale.",
    howTo: [
      'Each round one player gives the clue. They pick a scale between two opposites — like Cold ↔ Hot — and press and hold the dial to see a secret target spot on it.',
      'They say ONE thing out loud that belongs at that spot. Target nearly at Hot? "A cup of tea." Right in the middle? "A sunny day in Scotland." No numbers, no pointing!',
      'Everyone else drags the needle on their own phone to where they think the target is, then locks it in. You can argue about it out loud — but nobody sees anyone else\'s needle until the reveal!',
      'Reveal! The closer you are, the more you score.',
      'The clue-giver job goes round the table.',
    ],
    win: `Bullseye ${BANDS[0].points} · close ${BANDS[1].points} · near ${BANDS[2].points} points. The clue-giver scores the AVERAGE of everyone's points — so a good clue pays! Most points at the end wins.`,
  },
}
