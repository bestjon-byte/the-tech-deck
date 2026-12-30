// ── 📵 Somebody's phone has gone, and it's their go ─────────
//
// Without this the whole table sits and waits. When it's an away player's turn,
// everyone gets a "Play for Sam" button (components/AwayCover.jsx). One tap, and one
// phone makes Sam's moves until Sam's back. Their phone coming back hands it back.
//
// A game joins in with, in its index.js:
//   moveFor(storage, name)   makes one sensible, legal move for them
//   waitingFor(root)         who the game's stuck on, if it isn't just `currentTurn`
//
// Storage `cover`: { name: true } for each player being played for.

import { LiveObject } from '../liveblocks.config'

export const waitingFor = (game, root) => (game.waitingFor ? game.waitingFor(root) : root.currentTurn) || null

// Start playing for somebody.
export function startCover(storage, name) {
  if (!storage.get('cover')) storage.set('cover', new LiveObject({})) // a room from before this existed
  storage.get('cover').set(name, true)
}

// They're back.
export function stopCover(storage, name) {
  storage.get('cover')?.delete(name)
}
