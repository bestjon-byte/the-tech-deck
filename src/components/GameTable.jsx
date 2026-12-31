import TopBar from './TopBar'
import TurnBanner from './TurnBanner'
import ActionMessage from './ActionMessage'
import { useActionMessage } from '../engine/announce'

// The frame round every card game: the top bar, whose turn it is, what just
// happened, then the game itself.
//   isMyTurn, currentTurn, emoji, text   see TurnBanner
//   hideAfter   how long each message stays up (ms)
//   onLeave     only if leaving needs to do something first (poker)
export default function GameTable({ className = '', hideAfter = 3500, onLeave, children, ...turn }) {
  const message = useActionMessage(hideAfter)
  return (
    <div className={`game-board ${className}`}>
      <TopBar onLeave={onLeave} />
      <TurnBanner {...turn} />
      <ActionMessage message={message} />
      {children}
    </div>
  )
}

// The blink before the cards arrive from the room.
export function Dealing() {
  return <div className="lobby"><p className="lobby-sub">Dealing the cards…</p></div>
}
