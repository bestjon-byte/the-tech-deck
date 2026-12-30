// ── The game library ───────────────────────────────────────
//
// Every game in The Tech Deck is described by one entry in the GAMES list
// below. The lobby builds its game-mode buttons from this list, the game screen
// picks which board to show, and the "How to play" pop-up reads each game's
// `rules` — so adding a new game is just:
//
//   1. Write a board component in  games/boards/
//   2. (If it needs custom dealing/rules) add a setup + rules helper in games/rules/
//   3. Add an entry here
//
// ...with NO changes needed to the lobby, the router, or anything else.
//
// Each entry can have:
//   id        — short key, also stored in Liveblocks as `gameMode`
//   name      — shown on the lobby button
//   emoji     — little icon for the button + turn banner
//   Board     — the React component that plays the game
//   deal      — how many cards each player starts with:
//                 { pickable: true,  default, min, max }   → host chooses (shows the +/- picker)
//                 { pickable: false, perPlayer: (n)=>count } → fixed by player count
//                 { all: true }                            → the game deals the whole deck itself
//   setup     — runs (inside a mutation) when the game starts. Gets
//               ({ storage, playerIds, count }). Deals the cards and sets up any
//               extra state (turns, books...).
//   lobbyHint — OPTIONAL (playerCount) => string shown under the buttons.
//   maxPlayers — OPTIONAL: the lobby won't start with more players than this
//   bank      — OPTIONAL true: players bring their saved 💰 chips (setup also gets `banks`)
//   stakes    — OPTIONAL { summary, settle }: can be played for chips from everyone's bank
//               (host turns it on in the lobby — see engine/stakes.js + games/stakesRules.js)
//   rules     — { objective, howTo: [steps], win } shown in the How-to-play pop-up.
//   kind      — OPTIONAL 'talk' for talking games (no cards: Imposter…). The lobby
//               has a 🃏 Card games / 🗣️ Talking games switch; talk games skip
//               spectator mode and the chips pill.
//   minPlayers — OPTIONAL: the lobby won't start with fewer players than this
//   options   — OPTIONAL host settings shown in the lobby, passed to setup as
//               `options` (and remembered for Play Again):
//               [{ id, label, default, choices: [{ value, label, desc? }], showIf?(opts) }]
//               setup also gets `host` (the name of whoever pressed Start).
//   spectate  — OPTIONAL false: no 👀 spectator mode (games whose cards aren't in `hands`)

import { dealToPlayers } from '../engine/table'
import { beginTurns } from '../engine/turns'
import { clearAnnouncements } from '../engine/announce'

import FreePlayBoard from './boards/FreePlayBoard'
import GoFishBoard from './boards/GoFishBoard'
import CrazyEightsBoard from './boards/CrazyEightsBoard'
import SnapBoard from './boards/SnapBoard'
import OldMaidBoard from './boards/OldMaidBoard'
import SevensBoard from './boards/SevensBoard'
import KnockoutWhistBoard from './boards/KnockoutWhistBoard'
import ShitheadBoard from './boards/ShitheadBoard'
import BigTwoBoard from './boards/BigTwoBoard'
import PokerBoard from './boards/PokerBoard'
import BlackJackBoard from './boards/BlackJackBoard'
import StatAttackBoard from './boards/StatAttackBoard'

import { setupCrazyEights } from './rules/crazyEights'
import { extractBooks } from './rules/goFish'
import { setupSnap } from './rules/snap'
import { setupOldMaid } from './rules/oldMaid'
import { setupSevens } from './rules/sevens'
import { setupKnockoutWhist } from './rules/knockoutWhist'
import { setupShithead, packsFor } from './rules/shithead'
import { setupBigTwo } from './rules/bigTwo'
import { setupBlackJack } from './rules/blackJack'
import { setupStatAttack, DEFAULT_STAT_ATTACK, MAX_PLAYERS as STAT_ATTACK_MAX } from './rules/statAttack'
import { PACK_LIST as STAT_PACKS } from './packs'
import { STAKES } from './stakesRules'
import { setupPoker, START_CHIPS, START_BLINDS, BLINDS_UP_EVERY } from './rules/poker'
import ImposterBoard from './boards/ImposterBoard'
import { setupImposter, DEFAULT_SETTINGS as IMPOSTER_DEFAULTS, POINTS as IMPOSTER_POINTS } from './rules/imposter'
import { CATEGORIES as IMPOSTER_CATEGORIES, MIXED as IMPOSTER_MIXED } from './words/imposterWords'
import DialBoard from './boards/DialBoard'
import { setupDial, DEFAULT_DIAL, BANDS as DIAL_BANDS } from './rules/dialItIn'
import ScribbleBoard from './boards/ScribbleBoard'
import { setupScribble, DEFAULT_SCRIBBLE, stepsFor } from './rules/scribble'
import JoshageBoard from './boards/JoshageBoard'
import GobbleBoard from './boards/GobbleBoard'
import { setupGobble, DEFAULT_GOBBLE, POINTS as GOBBLE_POINTS, PER_TURN as GOBBLE_PER_TURN } from './rules/gobbledygook'
import { CATEGORIES as GOBBLE_CATS, MIXED as GOBBLE_MIXED, phrasesIn as gobblePhrasesIn } from './words/gobblePhrases'
import NoteBoard from './boards/NoteBoard'
import { setupNote, DEFAULT_NOTE, TRAY as NOTE_TRAY, MAX_WORDS as NOTE_MAX } from './rules/dodgyNote'
import { ABOUT_CATS, ABOUT_PROMPTS } from './words/aboutQuestions'
import { setupJoshage, DEFAULT_JOSHAGE, POINTS as JOSHAGE_POINTS } from './rules/joshage'

// The two shelves in the lobby.
export const KINDS = [
  { id: 'cards', label: 'Card games', emoji: '🃏' },
  { id: 'talk', label: 'Talking games', emoji: '🗣️' },
]
export const kindOf = (game) => game.kind ?? 'cards'

export const GAMES = [
  {
    id: 'freeplay',
    minPlayers: 1, // every other game needs 2 unless it says otherwise
    name: 'Free Play',
    emoji: '🃏',
    Board: FreePlayBoard,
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
  },
  {
    id: 'gofish',
    stakes: STAKES.gofish, // 💰 how it pays out when played for chips (stakesRules.js)
    name: 'Go Fish',
    emoji: '🎣',
    Board: GoFishBoard,
    deal: { pickable: false, perPlayer: (n) => (n <= 2 ? 7 : 5) },
    setup({ storage, playerIds, count }) {
      dealToPlayers(storage, playerIds, count)
      beginTurns(storage, playerIds)
      // Dealt all four of a number? Lay that book down straight away, so the
      // book counts are right from the very first turn.
      const handsObj = storage.get('hands')
      const booksObj = storage.get('books')
      for (const pid of playerIds) {
        const { newHand, bookRanks } = extractBooks(handsObj.get(pid) ?? [])
        handsObj.set(pid, newHand)
        booksObj.set(pid, bookRanks)
      }
      clearAnnouncements(storage)
    },
    lobbyHint: (n) => `${n <= 2 ? 7 : 5} cards each · ask for matching ranks · most books when all 13 are down wins`,
    rules: {
      objective: "Collect 'books' — all four cards of the same number (four Kings, four 7s…).",
      howTo: [
        "On your turn, tap a number you're holding, then tap a player to ask them for it.",
        'If they have any, you get them all — and you go again!',
        "If they don't, you 'Go Fish' and draw from the deck.",
        'Four of a kind are laid down automatically as a book.',
      ],
      win: 'When all 13 books are laid down, whoever collected the most wins!',
    },
  },
  {
    id: 'crazy8s',
    stakes: STAKES.crazy8s,
    name: 'Crazy Eights',
    emoji: '🎵',
    Board: CrazyEightsBoard,
    deal: { pickable: false, perPlayer: (n) => (n <= 2 ? 7 : 5) },
    setup: setupCrazyEights,
    lobbyHint: () => 'Match the suit or number · 8s are wild · first to empty their hand wins',
    rules: {
      objective: 'Be the first to get rid of all your cards.',
      howTo: [
        'On your turn, play a card that matches the suit OR number of the top card.',
        "Can't play? Tap the deck to draw — that ends your turn.",
        '8s are wild — play one any time, then choose the next suit everyone must follow.',
      ],
      win: 'The first player with an empty hand wins!',
    },
  },
  {
    id: 'blackjack',
    stakes: STAKES.blackjack,
    name: 'Black Jack',
    emoji: '🖤',
    Board: BlackJackBoard,
    deal: { pickable: false, perPlayer: (n) => (n <= 6 ? 7 : 5) },
    setup: setupBlackJack,
    bots: { max: 8 }, // 🤖 computer players allowed
    maxPlayers: 8, // 5 cards each at 7–8 players still leaves a draw pile
    lobbyHint: (n) => `${n <= 6 ? 7 : 5} cards each · like Uno: match suit or number · 2 = pick up 2 · Black Jack = pick up 7`,
    rules: {
      objective: 'Be the first to get rid of all your cards — like Uno, with a normal deck.',
      howTo: [
        'On your turn, play a card that matches the suit OR number of the top card. Got more of the same number? Play them all together!',
        "Can't (or don't want to) play? Draw a card — that ends your turn.",
        '2 = the next player picks up 2. Black Jack (♠ or ♣) = pick up 7! They can pass it on by playing another 2 or Black Jack — it all adds up (2 + 2 + Black Jack = pick up 11).',
        'Red Jack (♥ or ♦) cancels a pick-up that\'s coming at you. With no pick-up it\'s just a normal Jack.',
        '3 is invisible — play it on anything, and the card under it still counts.',
        '7 reverses the direction of play (with 2 players you go again).',
        '8 makes the next player miss a go.',
        'Ace is wild — play it on anything and choose the next suit.',
        'With a pick-up coming at you, you can ONLY play a 2 or a Jack — otherwise you pick them all up.',
      ],
      win: 'The first player with an empty hand wins!',
    },
  },
  {
    id: 'snap',
    stakes: STAKES.snap,
    name: 'Snap',
    emoji: '👏',
    Board: SnapBoard,
    deal: { all: true },
    setup: setupSnap,
    lobbyHint: () => 'Flip cards to the middle · smash SNAP when two match · wrong call costs you 5 cards!',
    rules: {
      objective: 'Win all the cards by being fastest to spot a match.',
      howTo: [
        'Your cards stay face down. On your turn, tap Flip to turn your top card onto the middle.',
        'Watch the middle — when the top two cards are the same number, smash SNAP!',
        'Everyone who snaps gets their reaction time measured — after a 🥁 drumroll, the fastest wins the whole middle pile.',
        'No mashing! Snap when the cards DON\'T match and you lose 5 cards to the pile.',
        "Run out of cards and you're out.",
      ],
      win: 'The last player still holding cards wins!',
    },
  },
  {
    id: 'oldmaid',
    stakes: STAKES.oldmaid,
    name: 'Old Maid',
    emoji: '🙅',
    Board: OldMaidBoard,
    deal: { all: true },
    setup: setupOldMaid,
    lobbyHint: () => 'Throw away pairs · take a hidden card from the next player · avoid the lonely Queen',
    rules: {
      objective: "Don't get stuck holding the lonely Queen at the end.",
      howTo: [
        'Any pairs in your hand are thrown away automatically.',
        'On your turn, take one hidden card from the next player.',
        "If it matches a card you have, that pair is thrown away too.",
        "Empty your hand and you're safe!",
      ],
      win: 'Whoever is left holding the single Queen (the Old Maid) loses — everyone else wins!',
    },
  },
  {
    id: 'sevens',
    stakes: STAKES.sevens,
    name: 'Sevens',
    emoji: '🔢',
    Board: SevensBoard,
    deal: { all: true },
    setup: setupSevens,
    lobbyHint: () => 'Play the 7s, then build up and down each suit · pass if you\'re stuck',
    rules: {
      objective: 'Be the first to play all your cards onto the table.',
      howTo: [
        "The 7 of each suit starts that suit's row.",
        'Add cards next to a row: 8, 9, 10… going up, or 6, 5, 4… going down.',
        'If you have no card you can play, you must Pass.',
      ],
      win: 'The first player to empty their hand wins!',
    },
  },
  {
    id: 'knockout',
    stakes: STAKES.knockout,
    name: 'Knockout Whist',
    emoji: '🎩',
    Board: KnockoutWhistBoard,
    deal: { all: true }, // the game deals each round itself (hands shrink 7→1)
    setup: setupKnockoutWhist,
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
  },
  {
    id: 'shithead',
    stakes: STAKES.shithead,
    name: 'Shithead',
    emoji: '💩',
    Board: ShitheadBoard,
    deal: { all: true }, // deals 3 down + 3 up + 3 in hand itself
    setup: setupShithead,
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
  },
  {
    id: 'bigtwo',
    stakes: STAKES.bigtwo,
    name: 'Big Two',
    emoji: '2️⃣',
    Board: BigTwoBoard,
    deal: { all: true }, // deals a fixed hand size: 13 each for 4 players, 17 each for 2 or 3
    setup: setupBigTwo,
    bots: { max: 4 }, // 🤖 computer players allowed, up to 4 players in total
    maxPlayers: 4, // 13 or 17 cards each only works for 2–4
    lobbyHint: (n) => {
      if (n > 4) return `${n} players — Big Two is for 2–4`
      const size = n === 4 ? 13 : 17
      const opener = n === 3 ? '3♦ sits out — first player leads' : 'whoever holds the 3♦ leads first'
      return `${n} player${n === 1 ? '' : 's'} · ${size} cards each · ${opener}`
    },
    rules: {
      objective: 'Be the first to play every card in your hand.',
      howTo: [
        'Whoever holds the 3♦ leads first, and their opening play must include it.',
        'Play a single, a pair, a triple, or any 5-card poker hand (straight, flush, full house, four-of-a-kind, straight flush).',
        'Each turn you must beat the last play with a bigger one of the SAME size — or Pass.',
        'Ranks run 3 (lowest) up to King, Ace, then 2 (highest) · suits break ties: ♦ < ♣ < ♥ < ♠.',
        'Once everyone else has passed, the table clears and you lead again with anything.',
      ],
      win: 'The first player to empty their hand wins! Play carries on to rank everyone else.',
    },
  },
  {
    id: 'poker',
    name: "Texas Hold'em",
    emoji: '🤠',
    Board: PokerBoard,
    deal: { all: true }, // the game deals each hand itself
    setup: setupPoker,
    bots: { max: 8 }, // 🤖 computer players, up to 8 at the table
    bank: true, // 💰 players bring their saved chips (lib/bank.js) — shown in the lobby
    lobbyHint: (n) => `${n} player${n === 1 ? '' : 's'} · bring your 💰 chips (bots get ${START_CHIPS}) · blinds ${START_BLINDS.small}/${START_BLINDS.big}, doubling every ${BLINDS_UP_EVERY} hands`,
    rules: {
      objective: `Win everyone's chips! Your chips are saved on your phone after every hand — take them into any room. First game (or gone bust)? The bank gives you ${START_CHIPS}.`,
      howTo: [
        'You get 2 secret cards. 5 shared cards are dealt face up in the middle: 3 (the flop), then 1 (the turn), then 1 (the river).',
        'Before each new card(s) there is a round of betting. On your go: Fold (give up this hand), Check (bet nothing, if nobody has bet), Call (match the bet), or Bet/Raise (put more in).',
        'Two players start each hand with forced bets called blinds (SB = small blind, BB = big blind). The D button (dealer) moves round one seat every hand.',
        'Make the best 5-card hand from your 2 cards + the 5 shared ones. Best to worst: Royal Flush, Straight Flush, Four of a Kind, Full House, Flush, Straight, Three of a Kind, Two Pair, Pair, High Card.',
        'Everyone else folds? You win the pot without showing your cards. Otherwise the best hand at the end wins it.',
        "Can't match a bet? Go ALL IN — you can still win the part of the pot you matched.",
        'Your hand is shown under the table (e.g. "Pair of Kings") so you always know what you have.',
      ],
      win: 'Run out of chips and you are out. The last player with chips wins!',
    },
  },

  {
    id: 'statattack',
    stakes: STAKES.statattack,
    name: 'Stat Attack',
    emoji: '⚡',
    Board: StatAttackBoard,
    deal: { all: true }, // deals the whole pack itself
    setup: setupStatAttack,
    bots: { max: STAT_ATTACK_MAX }, // 🤖 computer players allowed
    minPlayers: 2,
    maxPlayers: STAT_ATTACK_MAX,
    spectate: false, // the cards aren't playing cards in `hands`
    lobbyHint: (n) => n < 2
      ? 'Stat Attack needs at least 2 players — add a 🤖 computer player!'
      : `${n} players · like Top Trumps · pick your card's best stat and win everyone's top card`,
    options: [
      {
        id: 'pack', label: 'Pack', default: DEFAULT_STAT_ATTACK.pack,
        choices: STAT_PACKS.map((p) => ({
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
  },

  // ── 🗣️ Talking games ────────────────────────────────────
  {
    id: 'imposter',
    kind: 'talk',
    name: 'Imposter',
    emoji: '🕵️',
    Board: ImposterBoard,
    deal: { all: true }, // no cards
    setup: setupImposter,
    minPlayers: 3,
    lobbyHint: (n) => n < 3
      ? `${n} player${n === 1 ? '' : 's'} — Imposter needs at least 3 (best with 4–8)`
      : `${n} players · one of you is the Imposter… 🕵️`,
    options: [
      {
        id: 'mode', label: 'The Imposter gets…', default: IMPOSTER_DEFAULTS.mode,
        choices: [
          { value: 'clueless', label: '🤷 No word', desc: "Classic. The Imposter KNOWS they're the Imposter, but only sees the category. Can they bluff?" },
          { value: 'undercover', label: '🥸 A similar word', desc: "Sneaky! The Imposter gets a close word (Penguin → Puffin) and has NO IDEA they're the Imposter. Everyone suspects everyone!" },
          { value: 'questions', label: '❓ A different question', desc: "Everyone answers a question on their phone — but the Imposter secretly got a different one! All the answers pop up at once next to the real question… whose doesn't fit?" },
        ],
      },
      {
        id: 'hint', label: 'Give the Imposter a hint?', default: IMPOSTER_DEFAULTS.hint,
        showIf: (o) => o.mode === 'clueless',
        choices: [
          { value: 'on', label: '💡 Yes', desc: 'The Imposter gets one vague word to help them bluff (great for younger players).' },
          { value: 'off', label: 'No', desc: 'Category only — hard mode for the Imposter!' },
        ],
      },
      {
        id: 'category', label: 'Words', default: IMPOSTER_DEFAULTS.category,
        showIf: (o) => o.mode !== 'questions',
        choices: [IMPOSTER_MIXED, ...IMPOSTER_CATEGORIES].map((c) => ({ value: c.id, label: `${c.emoji} ${c.name}` })),
      },
      {
        id: 'clueRounds', label: 'Clues each per round', default: IMPOSTER_DEFAULTS.clueRounds,
        showIf: (o) => o.mode !== 'questions',
        choices: [1, 2, 3].map((n) => ({ value: n, label: String(n) })),
      },
      {
        id: 'rounds', label: 'Rounds', default: IMPOSTER_DEFAULTS.rounds,
        choices: [3, 5, 8, 12].map((n) => ({ value: n, label: String(n) })),
      },
      {
        id: 'clueStyle', label: 'Clues are…', default: IMPOSTER_DEFAULTS.clueStyle,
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
      win: `+${IMPOSTER_POINTS.caughtVote} point for voting for the Imposter. +${IMPOSTER_POINTS.escape} points for the Imposter if they get away with it (or guess the word). Most points after the last round wins!`,
    },
  },
  {
    id: 'dial',
    kind: 'talk',
    name: 'Dial It In',
    emoji: '🎯',
    Board: DialBoard,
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
      win: `Bullseye ${DIAL_BANDS[0].points} · close ${DIAL_BANDS[1].points} · near ${DIAL_BANDS[2].points} points. The clue-giver scores the AVERAGE of everyone's points — so a good clue pays! Most points at the end wins.`,
    },
  },
  {
    id: 'scribble',
    kind: 'talk',
    name: 'Scribble Whispers',
    emoji: '🖍️',
    Board: ScribbleBoard,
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
        '🔊 Turn on the laugh-o-meter on one phone. It listens to how LOUD everyone laughs: +5 for the loudest page of each chain, +2 for the second. (It only measures noise. Nothing\'s recorded.)',
      ],
      win: 'Reactions and loud laughs score points. If a chain comes back with the SAME words it started with, it\'s a ⭐ perfect chain: +3 for everyone on it. Most points wins — but honestly, the laughing is the point.',
    },
  },
  {
    id: 'joshage',
    kind: 'talk',
    name: 'Joshage',
    emoji: '🤥',
    Board: JoshageBoard,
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
      win: `Find the truth +${JOSHAGE_POINTS.truth} · each player fooled by your fib +${JOSHAGE_POINTS.fool} · each ❤️ +${JOSHAGE_POINTS.like}. Points DOUBLE halfway through, and the last question — THE BIG FIB — is worth triple! Most points wins.`,
    },
  },
  {
    id: 'gobble',
    kind: 'talk',
    name: 'Gobbledygook',
    emoji: '🤪',
    Board: GobbleBoard,
    deal: { all: true }, // no cards
    setup: setupGobble,
    minPlayers: 3,
    lobbyHint: (n) => n < 3
      ? 'Gobbledygook needs at least 3 players'
      : `${n} players · say the nonsense out loud, shout the real phrase first! 🗣️`,
    options: [
      {
        id: 'category', label: 'Phrases', default: DEFAULT_GOBBLE.category,
        choices: [GOBBLE_MIXED, ...GOBBLE_CATS].map((c) => ({
          value: c.id, label: `${c.emoji} ${c.name}`, desc: `${gobblePhrasesIn(c.id).length} phrases`,
        })),
      },
      {
        id: 'laps', label: 'Turns as judge each', default: DEFAULT_GOBBLE.laps,
        choices: [1, 2, 3].map((n) => ({ value: n, label: String(n), desc: `${n * GOBBLE_PER_TURN} phrases each time round` })),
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
        `Each judge does ${GOBBLE_PER_TURN} phrases, then the judge job moves round the table.`,
      ],
      win: `Shout it first: +${GOBBLE_POINTS.clean} points (+${GOBBLE_POINTS.hinted} after a hint). Most points at the end wins!`,
    },
  },
  {
    id: 'note',
    kind: 'talk',
    name: 'Dodgy Note',
    emoji: '✂️',
    Board: NoteBoard,
    deal: { all: true }, // no cards
    setup: setupNote,
    minPlayers: 3,
    maxPlayers: 10,
    lobbyHint: (n) => n < 3
      ? 'Dodgy Note needs at least 3 players'
      : `${n} players · ${NOTE_TRAY} word magnets each, one very dodgy note ✂️`,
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
        `You get ${NOTE_TRAY} word magnets of your own. Tap one to put it in your note (up to ${NOTE_MAX}). Tap it again to take it back, or drag to change the order.`,
        'Endings like "ing" snap onto the word before: lick + ing = licking.',
        'Rubbish words? Once a game you can swap all your juicy ones for new ones.',
        'The notes go up one at a time with no names on. Whoever\'s asked reads it OUT LOUD. The more serious the voice, the better!',
        'Everyone secretly votes for the best one: funniest, cleverest or just so wrong it\'s right (not their own). Then find out who wrote what.',
      ],
      win: 'Every vote for your note = 1 point. Most points at the end wins!',
    },
  },
]

// Look up a game by its id (falls back to the first game).
export function getGame(id) {
  return GAMES.find((g) => g.id === id) ?? GAMES[0]
}

// How many cards to deal each player for this game, given the player count.
export function dealCountFor(game, playerCount, pickedCount) {
  if (game.deal.pickable) return pickedCount
  if (game.deal.perPlayer) return game.deal.perPlayer(playerCount)
  return 0 // deal.all games ignore this — their setup deals everything
}

// The host's settings for a game: each option's default, overridden by picks.
// Options hidden by showIf are left at their default.
export function optionsFor(game, picked = {}) {
  const out = {}
  for (const o of game.options ?? []) out[o.id] = picked[o.id] ?? o.default
  return out
}
