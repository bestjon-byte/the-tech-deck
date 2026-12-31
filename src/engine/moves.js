import { useMutation } from '../liveblocks.config'

// Turn a move from a game's rules.js into something a button can call.
//   const play = useMove(playCard)      rules.js: playCard(storage, id, cardId)
//   play(me, card.id)
// Rules are plain functions of `storage`, so the tests can call them too.
export const useMove = (move) => useMutation(({ storage }, ...args) => move(storage, ...args), [move])
