import { useContext, useState, useEffect } from 'react'
import { GameContext } from './GameContext'
import { isMuted, setMuted, playSfx } from '../lib/sfx'
import { useCalm, setCalm } from '../lib/motion'
import { useStorage } from '../liveblocks.config'
import ChipTable from './ChipTable'
import HostLeave from './HostLeave'
import { useBank, bankToBring, chipText } from '../lib/bank'
import { usePauseActions } from '../engine/pause'

// The bar across the top of every game board: Leave button, ⏸️ pause (for everyone), a sound on/off
// button, an animations on/off button (✨ / 🧘 calm mode), a ? help button (which opens the game's instructions),
// your 💰 chips (tap for everyone's — the chip leaderboard; shows ×stake when playing for chips), and the room code.
// Leave needs two taps ("Sure?"), so a stray thumb can't drop you out of a game.
// The host gets asked instead: another game for everyone, or just leave (HostLeave).
// `onLeave` is only for a game with something to do first (poker).
export default function TopBar({ onLeave }) {
  const ctx = useContext(GameContext)
  const leave = onLeave ?? ctx.onLeave
  const [muted, setMutedState] = useState(isMuted)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [hostAsked, setHostAsked] = useState(false)
  const calm = useCalm()
  const { pause } = usePauseActions(ctx?.myId)
  const stake = useStorage((root) => root.stakes?.unit ?? 0)
  useBank() // re-render when my chips change
  const [chipsOpen, setChipsOpen] = useState(false)

  useEffect(() => {
    if (!confirmLeave) return
    const t = setTimeout(() => setConfirmLeave(false), 2500)
    return () => clearTimeout(t)
  }, [confirmLeave])

  function tapLeave() {
    if (ctx.isHost) setHostAsked(true)
    else if (confirmLeave) leave()
    else setConfirmLeave(true)
  }

  function toggleSound() {
    setMuted(!muted)
    setMutedState(!muted)
    if (muted) playSfx('pop') // a little blip so you know sound is back on
  }

  return (
    <div className={`top-bar${confirmLeave ? ' leaving' : ''}${ctx?.game?.kind === 'talk' ? '' : ' with-chips'}`}>
      <button
        className={`leave-btn${confirmLeave ? ' confirm' : ''}`}
        aria-label="Leave the game"
        onClick={tapLeave}
      >
        {confirmLeave ? 'Tap to leave' : <>←<span className="leave-word"> Leave</span></>}
      </button>
      <div className="top-bar-right">
        <button className="help-btn pause-btn" onClick={pause} aria-label="Pause the game for everyone"><span /><span /></button>
        <button className="help-btn" onClick={toggleSound} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>
          {muted ? '🔇' : '🔊'}
        </button>
        <button className="help-btn" onClick={() => setCalm(!calm)} aria-label={calm ? 'Turn animations on' : 'Turn animations off'}>
          {calm ? '🧘' : '✨'}
        </button>
        {ctx?.openHelp && (
          <button className="help-btn" onClick={ctx.openHelp} aria-label="How to play">?</button>
        )}
        {ctx?.game?.kind !== 'talk' && ( // no chips in talking games
          <button className={`chip-pill${stake > 0 ? ' at-stake' : ''}`} onClick={() => setChipsOpen(true)} aria-label="Everyone's chips">
            💰{chipText(bankToBring())}{stake > 0 && <span className="chip-pill-stake">×{stake}</span>}
          </button>
        )}
        <div className="game-code">{ctx.roomCode}</div>
      </div>
      {hostAsked && <HostLeave onLeave={leave} onClose={() => setHostAsked(false)} />}
      <ChipTable myId={ctx?.myId} open={chipsOpen} onClose={() => setChipsOpen(false)} />
    </div>
  )
}
