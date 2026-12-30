import { useContext, useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { GameContext } from './GameContext'
import { usePaused, usePauseActions, useClockPause } from '../engine/pause'
import { useHostMissing } from '../engine/host'
import CallTv from './CallTv'

// ⏸️ Covers the whole game while it's paused (mounted once, in GameHost). The board
// stays underneath, so half-written fibs and half-finished drawings are still there.
// It's also where the host can end the game early and pick another one.
export default function PauseScreen({ roomCode }) {
  const { myId, isCreator, chooseGame, takeOver } = useContext(GameContext)
  const paused = usePaused()
  const { resume } = usePauseActions(myId)
  useClockPause(!!paused)
  const hostMissing = useHostMissing(isCreator)
  // Put the iPhone keyboard away, or it'd sit on top of the pause screen.
  useEffect(() => { if (paused) document.activeElement?.blur?.() }, [paused])
  if (!paused) return null
  return createPortal(
    <div className="pause-screen" role="dialog" aria-modal="true" aria-label="Game paused">
      <div className="pause-icon">⏸️</div>
      <h2>Paused</h2>
      <p className="lobby-sub">{paused.by === myId ? 'You paused it. Everything\'s stopped, so take your time.' : `${paused.by} needs a minute. All the clocks have stopped.`}</p>
      <button className="big-btn create-btn" onClick={resume}>▶️ Carry on</button>
      {isCreator && <EndGame onEnd={chooseGame} />}
      {hostMissing && <button className="big-btn back-btn" onClick={takeOver}>👑 The host's gone. Take over</button>}
      <p className="lobby-sub">Room code: <b>{roomCode}</b></p>
      <CallTv roomCode={roomCode} me={myId} />
    </div>,
    document.body,
  )
}

// Two taps, so a stray thumb can't bin everyone's game.
function EndGame({ onEnd }) {
  const [sure, setSure] = useState(false)
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 4000)
    return () => clearTimeout(t)
  }, [sure])
  return (
    <button className={`big-btn ${sure ? 'danger-btn' : 'back-btn'}`} onClick={() => (sure ? onEnd() : setSure(true))}>
      {sure ? 'Sure? Nobody wins this one' : '🛑 End this game, pick another'}
    </button>
  )
}
