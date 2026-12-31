import Board from './Board'
import { setupNote, DEFAULT_NOTE, TRAY, MAX_WORDS } from './rules'

export default {
  id: 'note',
  kind: 'talk',
  name: 'Dodgy Note',
  emoji: '✂️',
  Board,
  deal: { all: true }, // no cards
  setup: setupNote,
  minPlayers: 3,
  maxPlayers: 10,
  lobbyHint: (n) => n < 3
    ? 'Dodgy Note needs at least 3 players'
    : `${n} players · ${TRAY} word magnets each, one very dodgy note ✂️`,
  options: [
    {
      id: 'deck', label: 'Which magnets?', default: DEFAULT_NOTE.deck,
      choices: [
        { value: 'innocent', label: '😇 Innocent', desc: 'Silly words for everyone: bums, geese and exploding custard' },
        { value: 'innuendo', label: '😏 Innuendo', desc: 'For grown-ups. Every word is perfectly innocent. Your mind isn\'t.' },
      ],
    },
    {
      id: 'rounds', label: 'Rounds', default: DEFAULT_NOTE.rounds,
      choices: [3, 5, 8].map((n) => ({ value: n, label: String(n) })),
    },
    {
      id: 'timer', label: 'Clock', default: DEFAULT_NOTE.timer,
      choices: [
        { value: 75, label: '⏱️ 75s' },
        { value: 120, label: '🐢 2 min' },
        { value: 0, label: '♾️ No clock', desc: 'Take as long as you like (the host can hurry people up)' },
      ],
    },
    {
      id: 'words', label: 'Used magnets', default: DEFAULT_NOTE.words,
      choices: [
        { value: 'fresh', label: '🧲 Get replaced', desc: 'New words every round for the ones you used' },
        { value: 'shrink', label: '🫥 Gone for good', desc: 'Hard mode! Your fridge gets emptier every round' },
      ],
    },
  ],
  rules: {
    objective: 'Get the message across using ONLY the word magnets on your fridge. It won\'t come out right. That\'s the point.',
    howTo: [
      'Everyone has the same message to get across, like "Tell someone you\'ve blocked the toilet".',
      `You get ${TRAY} word magnets of your own. Tap one to put it in your note (up to ${MAX_WORDS}). Tap it again to take it back, or drag to change the order.`,
      'Endings like "ing" snap onto the word before: lick + ing = licking.',
      'Rubbish words? Once a game you can swap all your juicy ones for new ones.',
      'The notes go up one at a time with no names on. Whoever\'s asked reads it OUT LOUD. The more serious the voice, the better!',
      'Everyone secretly votes for the best one: funniest, cleverest or just so wrong it\'s right (not their own). Then find out who wrote what.',
    ],
    win: 'Every vote for your note = 1 point. Most points at the end wins!',
  },
}
