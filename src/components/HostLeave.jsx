import { useContext } from 'react'
import { createPortal } from 'react-dom'
import { GameContext } from './GameContext'

// What the host gets when they tap Leave in the middle of a game. Most of the
// time they only want a different game, not a different room, so that's first.
// Drawn straight into <body>: the top bar's blur would otherwise trap it.
export default function HostLeave({ onLeave, onClose }) {
  const { chooseGame, roomCode } = useContext(GameContext)
  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label="Leave the game" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">Had enough of this one?</div>
        <button className="big-btn create-btn" onClick={chooseGame}>🎮 Pick another game</button>
        <p className="leave-note">Everyone goes back to room {roomCode}. Nobody wins this one.</p>
        <button className="big-btn back-btn" onClick={onLeave}>🚪 Just me, I'm off</button>
        <p className="leave-note">You leave the room. Everyone else stays.</p>
        <button className="big-btn back-btn" onClick={onClose}>Keep playing</button>
      </div>
    </div>,
    document.body,
  )
}
