import Board from './Board'
import { setupGobble, DEFAULT_GOBBLE, POINTS, PER_TURN } from './rules'
import { CATEGORIES, MIXED, phrasesIn } from './phrases'

export default {
  id: 'gobble',
  kind: 'talk',
  name: 'Gobbledygook',
  emoji: '🤪',
  Board,
  deal: { all: true }, // no cards
  setup: setupGobble,
  minPlayers: 3,
  lobbyHint: (n) => n < 3
    ? 'Gobbledygook needs at least 3 players'
    : `${n} players · say the nonsense out loud, shout the real phrase first! 🗣️`,
  options: [
    {
      id: 'category', label: 'Phrases', default: DEFAULT_GOBBLE.category,
      choices: [MIXED, ...CATEGORIES].map((c) => ({
        value: c.id, label: `${c.emoji} ${c.name}`, desc: `${phrasesIn(c.id).length} phrases`,
      })),
    },
    {
      id: 'laps', label: 'Turns as judge each', default: DEFAULT_GOBBLE.laps,
      choices: [1, 2, 3].map((n) => ({ value: n, label: String(n), desc: `${n * PER_TURN} phrases each time round` })),
    },
    {
      id: 'timer', label: 'Clock', default: DEFAULT_GOBBLE.timer,
      choices: [
        { value: 45, label: '⏱️ 45s' },
        { value: 60, label: '⏱️ 60s' },
        { value: 90, label: '🐢 90s' },
        { value: 0, label: '♾️ No clock', desc: 'The judge says when to give up' },
      ],
    },
  ],
  rules: {
    objective: 'Crack the gobbledygook! Say the nonsense words out loud until you HEAR the real phrase hiding in them — and shout it first.',
    howTo: [
      'Everyone\'s phone shows some nonsense words, like "Pole Lab Air".',
      'Say them OUT LOUD. Again. Faster! Suddenly you hear it… "POLAR BEAR!" Shout it!',
      'One player is the JUDGE. Only their phone has the real answer (press and hold to see it — keep it hidden!).',
      'The judge taps the name of whoever shouted the right answer first. The judge\'s word is final! (Tapped the wrong name? There\'s an "Oops" button.)',
      'Stuck? The judge can give a 💡 hint: the first word, and a box for every letter of the rest.',
      `Each judge does ${PER_TURN} phrases, then the judge job moves round the table.`,
    ],
    win: `Shout it first: +${POINTS.clean} points (+${POINTS.hinted} after a hint). Most points at the end wins!`,
  },
}
