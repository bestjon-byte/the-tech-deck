import { createContext } from 'react'

// What the shared parts of a game screen (the top bar, the winner screen, spectating)
// need, so no board has to pass it along: { myId, roomCode, game, isHost, onLeave,
// openHelp, playAgain, playAgainProblem, chooseGame, takeOver }. Set by GameHost in App.jsx.
export const GameContext = createContext(null)
