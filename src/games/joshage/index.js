import Board from './Board'
import { setupJoshage, DEFAULT_JOSHAGE, POINTS } from './rules'
import { ABOUT_CATS, ABOUT_PROMPTS } from './aboutQuestions'

export default {
  id: 'joshage',
  kind: 'talk',
  name: 'Joshage',
  emoji: '🤥',
  Board,
  deal: { all: true }, // no cards
  setup: setupJoshage,
  minPlayers: 2,
  maxPlayers: 10,
  lobbyHint: (n) => n < 2
    ? 'Joshage needs at least 2 players'
    : `${n} players · fill the blank with a fib, then find the truth 🤥${n < 4 ? ' (Joshage adds fibs of its own)' : ''}`,
  options: [
    {
      id: 'mode', label: 'What kind of questions?', default: DEFAULT_JOSHAGE.mode,
      choices: [
        { value: 'trivia', label: '🇬🇧 Weird but true', desc: 'Bizarre real facts — mostly British, nothing about American baseball. Penguins, pasties, Big Ben, Wallace & Gromit…' },
        { value: 'us', label: '👨‍👩‍👧 All about us', desc: "Questions about the people in the room! Everyone answers a few about themselves first (\"Mum's secret talent is…\"), then fibs about everyone else." },
      ],
    },
    {
      id: 'length', label: 'How many questions?', default: DEFAULT_JOSHAGE.length,
      showIf: (o) => o.mode !== 'us',
      choices: [5, 7, 9].map((n) => ({ value: n, label: String(n) })),
    },
    {
      id: 'about', label: 'Questions about what?', default: DEFAULT_JOSHAGE.about,
      showIf: (o) => o.mode === 'us',
      choices: ABOUT_CATS.map((c) => ({ value: c.id, label: c.label, desc: c.id === 'mix' ? `A bit of everything (${ABOUT_PROMPTS.length} questions, and it remembers which ones you've had)` : undefined })),
    },
    {
      id: 'laps', label: 'Turns in the hot seat each', default: DEFAULT_JOSHAGE.laps,
      showIf: (o) => o.mode === 'us',
      choices: [1, 2, 3].map((n) => ({ value: n, label: String(n) })),
    },
    {
      id: 'timer', label: 'Clock', default: DEFAULT_JOSHAGE.timer,
      choices: [
        { value: 'quick', label: '⏱️ Quick', desc: '45 seconds to fib, 25 to find the truth' },
        { value: 'chill', label: '🐢 Chill', desc: '90 seconds to fib, 45 to find the truth' },
        { value: 'off', label: '♾️ No clock', desc: 'Take as long as you like (the host can hurry people up)' },
      ],
    },
    {
      id: 'voice', label: 'Read the questions out?', default: DEFAULT_JOSHAGE.voice,
      choices: [
        { value: 'on', label: '🎙️ Yes', desc: "The TV reads every question out loud, or the host's phone if there's no TV (turn the volume up!)" },
        { value: 'off', label: '🔇 No' },
      ],
    },
  ],
  rules: {
    objective: "Fool your friends with fibs — and don't get fooled yourself! Find the TRUTH hiding among everyone's lies.",
    howTo: [
      'A weird-but-true fact comes up with a word missing: "Scotland\'s official national animal is the ____."',
      'Everyone secretly writes a FIB to fill the gap — something believable enough to fool the others. Stuck? Tap 🎲 Lie for me.',
      'Accidentally wrote the real answer? Your phone tells you (shh!) — write a fib instead.',
      'Then all the fibs AND the truth are shuffled together. Tap the one you think is TRUE. (You can\'t pick your own fib!)',
      'Tap ❤️ on any fib that made you laugh — its writer gets a bonus.',
      'The reveal: each answer people fell for is unmasked one by one… and the truth comes last. 🤖 Watch out for Joshage\'s own sneaky fibs!',
      'Each question, a different player picks from 4 mystery topics.',
      '👨‍👩‍👧 All about us: first answer questions about YOURSELF truthfully. Then everyone fibs about you — and you score for everyone who picks a fib instead of your truth!',
    ],
    win: `Find the truth +${POINTS.truth} · each player fooled by your fib +${POINTS.fool} · each ❤️ +${POINTS.like}. Points DOUBLE halfway through, and the last question — THE BIG FIB — is worth triple! Most points wins.`,
  },
}
