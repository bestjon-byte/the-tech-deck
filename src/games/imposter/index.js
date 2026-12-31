import Board from './Board'
import { setupImposter, DEFAULT_SETTINGS, POINTS } from './rules'
import { CATEGORIES, MIXED } from './words'

export default {
  id: 'imposter',
  kind: 'talk',
  name: 'Imposter',
  emoji: '🕵️',
  Board,
  deal: { all: true }, // no cards
  setup: setupImposter,
  minPlayers: 3,
  lobbyHint: (n) => n < 3
    ? `${n} player${n === 1 ? '' : 's'} — Imposter needs at least 3 (best with 4–8)`
    : `${n} players · one of you is the Imposter… 🕵️`,
  options: [
    {
      id: 'mode', label: 'The Imposter gets…', default: DEFAULT_SETTINGS.mode,
      choices: [
        { value: 'clueless', label: '🤷 No word', desc: "Classic. The Imposter KNOWS they're the Imposter, but only sees the category. Can they bluff?" },
        { value: 'undercover', label: '🥸 A similar word', desc: "Sneaky! The Imposter gets a close word (Penguin → Puffin) and has NO IDEA they're the Imposter. Everyone suspects everyone!" },
        { value: 'questions', label: '❓ A different question', desc: "Everyone answers a question on their phone — but the Imposter secretly got a different one! All the answers pop up at once next to the real question… whose doesn't fit?" },
      ],
    },
    {
      id: 'hint', label: 'Give the Imposter a hint?', default: DEFAULT_SETTINGS.hint,
      showIf: (o) => o.mode === 'clueless',
      choices: [
        { value: 'on', label: '💡 Yes', desc: 'The Imposter gets one vague word to help them bluff (great for younger players).' },
        { value: 'off', label: 'No', desc: 'Category only — hard mode for the Imposter!' },
      ],
    },
    {
      id: 'category', label: 'Words', default: DEFAULT_SETTINGS.category,
      showIf: (o) => o.mode !== 'questions',
      choices: [MIXED, ...CATEGORIES].map((c) => ({ value: c.id, label: `${c.emoji} ${c.name}` })),
    },
    {
      id: 'clueRounds', label: 'Clues each per round', default: DEFAULT_SETTINGS.clueRounds,
      showIf: (o) => o.mode !== 'questions',
      choices: [1, 2, 3].map((n) => ({ value: n, label: String(n) })),
    },
    {
      id: 'rounds', label: 'Rounds', default: DEFAULT_SETTINGS.rounds,
      choices: [3, 5, 8, 12].map((n) => ({ value: n, label: String(n) })),
    },
    {
      id: 'clueStyle', label: 'Clues are…', default: DEFAULT_SETTINGS.clueStyle,
      showIf: (o) => o.mode !== 'questions',
      choices: [
        { value: 'say', label: '🗣️ Said out loud' },
        { value: 'type', label: '⌨️ Typed in', desc: 'Everyone types their clue — they all show up on the vote screen.' },
      ],
    },
  ],
  rules: {
    objective: "Everyone gets the same secret word — except the Imposter. Find the Imposter… or, if it's you, don't get caught!",
    howTo: [
      'Press and hold the card to see your secret word (keep it hidden!). The Imposter sees "You\'re the IMPOSTER" and just the category.',
      'Take turns round the table saying ONE word about your word. Too obvious and the Imposter works it out — too vague and you look like the Imposter!',
      'The Imposter has to bluff a clue that fits, by listening to everyone else.',
      'Then talk it over and secretly vote on your phone for who you think the Imposter is. Most votes is voted out — a tie means nobody is!',
      'Caught? The Imposter gets ONE last guess at the word, from 12 choices. Guess right and they still get away with it!',
      '🥸 Similar-word mode: the Imposter gets a close word (Penguin → Puffin) and doesn\'t even know they\'re the Imposter. Listen out for clues that are slightly off…',
      '❓ Questions mode: everyone secretly answers a question on their phone — the Imposter got a different one! Then every answer pops up next to the REAL question. Argue about whose answer doesn\'t fit, then vote. (If that\'s you… defend your answer!)',
    ],
    win: `+${POINTS.caughtVote} point for voting for the Imposter. +${POINTS.escape} points for the Imposter if they get away with it (or guess the word). Most points after the last round wins!`,
  },
}
