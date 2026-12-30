import Board from './Board'
import { setupStatAttack, DEFAULT_STAT_ATTACK, MAX_PLAYERS } from './rules'
import { PACK_LIST } from './packs'
import stakes from './stakes'

export default {
  id: 'statattack',
  stakes,
  name: 'Stat Attack',
  emoji: '⚡',
  Board,
  deal: { all: true }, // deals the whole pack itself
  setup: setupStatAttack,
  bots: { max: MAX_PLAYERS }, // 🤖 computer players allowed
  minPlayers: 2,
  maxPlayers: MAX_PLAYERS,
  spectate: false, // the cards aren't playing cards in `hands`
  lobbyHint: (n) => n < 2
    ? 'Stat Attack needs at least 2 players — add a 🤖 computer player!'
    : `${n} players · like Top Trumps · pick your card's best stat and win everyone's top card`,
  options: [
    {
      id: 'pack', label: 'Pack', default: DEFAULT_STAT_ATTACK.pack,
      choices: PACK_LIST.map((p) => ({
        value: p.id,
        label: `${p.emoji} ${p.name}`,
        desc: `${p.cards.length} cards · ${p.stats.map((s) => s.label).join(' · ')}`,
      })),
    },
    {
      id: 'limit', label: 'How long?', default: DEFAULT_STAT_ATTACK.limit,
      choices: [
        { value: 'all', label: '🏆 Win every card', desc: 'Proper rules — play until one player has the whole pack. Can take a while!' },
        { value: 15, label: '⏱️ 15 rounds', desc: 'Most cards after 15 rounds wins (a tie = sudden death)' },
        { value: 30, label: '⏱️ 30 rounds', desc: 'Most cards after 30 rounds wins (a tie = sudden death)' },
      ],
    },
  ],
  rules: {
    objective: 'Win every card in the pack! Each card is a real car, plane, fish or sweet with real numbers on it.',
    howTo: [
      'The whole pack is dealt out. You can only see YOUR top card.',
      "When it's your pick, choose the stat on your card you think will beat everyone else's — like Top speed or Power.",
      'Everyone\'s top card is turned over and compared on that stat. The best one wins ALL of them, and they go to the bottom of the winner\'s pile.',
      'Careful: for some stats LOWER wins — the quickest 0–60, the lightest car, the oldest plane or sweet. The card tells you.',
      'The winner picks next.',
      'A draw? All the cards go in the middle and the same player picks again. Whoever wins the next round takes the middle too!',
      "Run out of cards and you're out.",
    ],
    win: 'Win every card in the pack to win the game (or have the most cards when the rounds run out).',
  },
}
