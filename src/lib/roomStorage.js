import { LiveList, LiveObject } from '../liveblocks.config'

// What a brand-new room starts with. A new game with its own state adds a slot here.
//
// ONLY the phone that makes the room may use this. If two phones set the same room
// up, the second one's empty table replaces the first one's, cards and all. (That
// was the "everyone's cards vanished" bug.) Everybody else joins with NO_STORAGE.
export const NO_STORAGE = {}
export const newRoomStorage = (host = null) => ({
  host, // 👑 the host's phone (engine/host.js)
  deck: new LiveList([]),
  discardPile: new LiveList([]),
  hands: new LiveObject({}),
  gameStarted: false,
  paused: null, // ⏸️ { by, at } while the game's paused (engine/pause.js)
  house: null, // 🏠 { id, name } whose house this room's in (lib/house.js)
  gameMode: 'freeplay',
  currentTurn: '',
  playerOrder: new LiveList([]),
  books: new LiveObject({}),
  lastAction: new LiveObject({ message: '', id: 0, fx: null }), // fx = the special effect everyone plays (FXLayer)
  declaredSuit: '',
  snap: new LiveObject({}),
  whist: new LiveObject({}),
  shed: new LiveObject({}),
  bigTwo: new LiveObject({}),
  poker: new LiveObject({}),
  blackJack: new LiveObject({}),
  statAttack: new LiveObject({}), // ⚡ Stat Attack (games/statattack/rules.js) — piles + the round
  imposter: new LiveObject({}), // 🕵️ Imposter (games/imposter/rules.js) — replaced every round
  dial: new LiveObject({}), // 🎯 Dial It In (games/dial/rules.js) — replaced every round
  scribble: new LiveObject({}), // 🖍️ Scribble Whispers (games/scribble/rules.js) — replaced every round
  joshage: new LiveObject({}), // 🤥 Joshage (games/joshage/rules.js) — replaced every question
  gobble: new LiveObject({}), // 🤪 Gobbledygook (games/gobble/rules.js) — replaced every phrase
  note: new LiveObject({}), // ✂️ Dodgy Note (games/note/rules.js) — replaced every round
  gameOptions: null, // the host's lobby settings for this game (talking games), reused by Play Again
  watch: new LiveObject({}), // 👀 spectator requests (engine/spectate.js)
  cover: new LiveObject({}), // 📵 away players being played for (engine/cover.js)
  stakes: new LiveObject({ unit: 0, id: '', result: null }), // 💰 playing for chips (engine/stakes.js)
  bots: new LiveObject({}), // computer players: name → 'easy' | 'medium' | 'hard'
  lastDealCount: 5,
})

// Add anything that's missing: a room from before a game existed, or one whose
// maker lost signal before setting it up. Host's phone only.
export function fillRoom(storage) {
  for (const [key, value] of Object.entries(newRoomStorage())) {
    if (storage.get(key) === undefined) storage.set(key, value)
  }
}
