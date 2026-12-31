import Board from './Board'
import { setupScribble, DEFAULT_SCRIBBLE, stepsFor } from './rules'

export default {
  id: 'scribble',
  kind: 'talk',
  name: 'Scribble Whispers',
  emoji: '🖍️',
  Board,
  deal: { all: true }, // no cards
  setup: setupScribble,
  minPlayers: 3,
  maxPlayers: 10,
  lobbyHint: (n) => n < 3
    ? 'Scribble Whispers needs at least 3 players'
    : `${n} players · ${stepsFor(n)} pages per chain · you don't have to be good at drawing!`,
  options: [
    {
      id: 'timer', label: 'Clock', default: DEFAULT_SCRIBBLE.timer,
      choices: [
        { value: 'quick', label: '⏱️ Quick', desc: '60 seconds to draw, 40 to guess' },
        { value: 'chill', label: '🐢 Chill', desc: '100 seconds to draw, 60 to guess' },
        { value: 'off', label: '♾️ No clock', desc: 'Take as long as you like (the host can hurry people up)' },
      ],
    },
    {
      id: 'rounds', label: 'Rounds', default: DEFAULT_SCRIBBLE.rounds,
      choices: [1, 2, 3].map((n) => ({ value: n, label: String(n) })),
    },
  ],
  rules: {
    objective: 'Draw, guess, draw, guess… and watch your words turn into something ridiculous by the end of the chain!',
    howTo: [
      'Everyone writes something silly to start their own chain — like "A cat driving a bus". Stuck? Tap a 🎲 idea.',
      'Your words go to the next phone, and that player DRAWS them. No letters or numbers allowed!',
      'Their drawing goes to the next phone, and that player GUESSES what it is in words. Then the next player draws THAT guess… and so on round the table.',
      'You only ever see the one page before yours — so things go wonderfully wrong.',
      'Then it\'s the SHOW! Each chain is revealed page by page on everyone\'s phone while its owner reads it out.',
      'React 😂 🤩 ❤️ to every page you like (not your own): each one is a point for whoever made it.',
      '🔊 Turn on the laugh-o-meter on EVERY phone. They all listen to how LOUD everyone laughs, and share one score: +5 for the loudest page of each chain, +2 for the second. (It only measures noise. Nothing\'s recorded.)',
    ],
    win: 'Reactions and loud laughs score points. If a chain comes back with the SAME words it started with, it\'s a ⭐ perfect chain: +3 for everyone on it. Most points wins — but honestly, the laughing is the point.',
  },
}
