// ── The game library ───────────────────────────────────────
//
// Every game lives in its own folder, and its index.js says what it is: its name,
// how to deal, its settings and its instructions. The lobby, the game screen, the
// "How to play" pop-up and Play Again all read that, so adding a game is a new
// folder plus one line here. Recipe: docs/adding-a-game.md.
//
// What a game's index.js can have:
//   id, name, emoji
//   Board      its screen
//   setup      runs (inside a mutation) when the game starts. Gets { storage,
//              playerIds, count, banks, options, host } and deals
//   deal       { pickable: true, default, min, max }     the host chooses how many cards
//              { pickable: false, perPlayer: (n) => 5 }  fixed by the number of players
//              { all: true }                             the game deals for itself
//   rules      { objective, howTo: [steps], win }: the How to play pop-up
//   kind       'talk' for talking games: no cards, chips or spectating
//   minPlayers (2 if you don't say), maxPlayers
//   lobbyHint  (n) => a line under the buttons
//   options    the host's settings: [{ id, label, default, choices: [{ value, label,
//              desc? }], showIf?(opts) }]. `setup` gets them as `options`
//   bots       { max }: 🤖 computer players allowed
//   moveFor    (storage, name) => one sensible go for somebody whose phone has gone, and
//   waitingFor (root) => who the game's stuck on, if it isn't `currentTurn` (engine/cover.js)
//   stakes     { summary, settle(root) }: how it pays out for chips (engine/stakes.js)
//   isOut      (root, name) => is this player out? Then they can spectate (engine/spectate.js)
//   isOver     (root) => has it finished? (only if `stakes` can't tell)
//   spectate   false: no 👀 spectating

import freeplay from './freeplay'
import gofish from './gofish'
import crazy8s from './crazy8s'
import blackjack from './blackjack'
import snap from './snap'
import oldmaid from './oldmaid'
import sevens from './sevens'
import knockout from './knockout'
import shithead from './shithead'
import bigtwo from './bigtwo'
import poker from './poker'
import statattack from './statattack'
import imposter from './imposter'
import dial from './dial'
import scribble from './scribble'
import joshage from './joshage'
import gobble from './gobble'
import note from './note'

// In the order the lobby shows them.
export const GAMES = [
  freeplay, gofish, crazy8s, blackjack, snap, oldmaid, sevens, knockout, shithead, bigtwo, poker, statattack,
  imposter, dial, scribble, joshage, gobble, note,
]

// The two shelves in the lobby.
export const KINDS = [
  { id: 'cards', label: 'Card games', emoji: '🃏' },
  { id: 'talk', label: 'Talking games', emoji: '🗣️' },
]
export const kindOf = (game) => game.kind ?? 'cards'

// Look up a game by its id (falls back to the first game).
export const getGame = (id) => GAMES.find((g) => g.id === id) ?? GAMES[0]

// How many cards to deal each player for this game, given the player count.
export function dealCountFor(game, playerCount, pickedCount) {
  if (game.deal.pickable) return pickedCount
  if (game.deal.perPlayer) return game.deal.perPlayer(playerCount)
  return 0 // deal.all games ignore this: their setup deals everything
}

// The host's settings for a game: each option's default, overridden by picks.
export function optionsFor(game, picked = {}) {
  return Object.fromEntries((game.options ?? []).map((o) => [o.id, picked[o.id] ?? o.default]))
}
