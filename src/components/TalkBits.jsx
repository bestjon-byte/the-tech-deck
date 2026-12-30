// Small pieces shared by the 🗣️ talking games.
import { useState } from 'react'
import TopBar from './TopBar'
import WinnerScreen from './WinnerScreen'
import { standings } from '../engine/talk'
import { listOf } from '../lib/text'

// "Shuffling the cards…" for the moment before the game's storage arrives.
export function TalkLoading({ children }) {
  return (
    <div className="game-board talk-board">
      <TopBar />
      <p className="talk-sub" style={{ marginTop: 40 }}>{children}</p>
    </div>
  )
}

// The final scores. `s` is the game's state, `detail(name)` the small print next to
// each player, `nobody` the title if everyone's on nought.
export function TalkWinner({ s, me, emoji, detail, nobody }) {
  const order = standings(s)
  const best = s.scores[order[0]] ?? 0
  const winners = order.filter((p) => s.scores[p] === best)
  const title = nobody && best === 0 ? nobody
    : winners.length > 1 ? `${listOf(winners)} win!`
    : winners[0] === me ? 'You win! 🎉' : `${winners[0]} wins!`
  return (
    <WinnerScreen
      className="talk"
      emoji={emoji}
      title={title}
      scores={order.map((p) => ({ name: p, medal: best > 0 && s.scores[p] === best ? '🥇' : undefined, detail: detail(p) }))}
    />
  )
}

// Seconds left, red for the last ten. No clock (null) shows nothing.
export function Clock({ left }) {
  if (left == null) return null
  const n = Math.max(0, left)
  return <div className={`scrib-clock${n <= 10 ? ' low' : ''}`}>⏱️ {n > 0 ? `${n}s` : "Time's up!"}</div>
}

// Press and HOLD to see a secret; let go and it hides again, so nobody glancing at
// your phone can read it.
export function HoldToPeek({ children, cover, className = '', label = 'Hold to see', onShown }) {
  const [shown, setShown] = useState(false)
  const show = (e) => { e.preventDefault(); setShown(true); onShown?.() }
  const hide = () => setShown(false)
  return (
    <div
      className={`hold-card ${className}${shown ? ' shown' : ''}`}
      onPointerDown={show} onPointerUp={hide} onPointerLeave={hide} onPointerCancel={hide}
      onContextMenu={(e) => e.preventDefault()}
      role="button" aria-label={label}
    >
      {shown ? <div className="hold-inside">{children}</div> : cover}
    </div>
  )
}

// A player's coloured initial. `hue(name)` comes from the board (hueOf by seat).
export function Avatar({ name, hue, size = 'md', online = true }) {
  return (
    <span className={`talk-avatar ${size}${online ? '' : ' away'}`} style={{ '--hue': hue(name) }}>
      {(name[0] ?? '?').toUpperCase()}
    </span>
  )
}

// "3/5 done · waiting for 🟣Sam 🟢Jo" — or `allDone` once nobody's left.
export function WaitingFor({ players, done, hue, online, verb, allDone }) {
  const waiting = players.filter((p) => !done[p])
  return (
    <div className="talk-waiting">
      {waiting.length === 0 ? allDone : (
        <>
          <span>{players.length - waiting.length}/{players.length} {verb} · waiting for</span>
          {waiting.map((p) => (
            <span key={p} className="talk-chip"><Avatar name={p} hue={hue} size="sm" online={online.has(p)} />{p}</span>
          ))}
        </>
      )}
    </div>
  )
}

// Everyone's total, best first, 👑 on the leader(s).
export function ScoreChips({ scores, me, hue }) {
  const order = Object.keys(scores ?? {}).sort((a, b) => scores[b] - scores[a])
  const best = scores?.[order[0]] ?? 0
  return (
    <div className="talk-scores">
      {order.map((p) => (
        <span key={p} className={`talk-score${p === me ? ' me' : ''}`} style={{ '--hue': hue(p) }}>
          <b>{best > 0 && scores[p] === best ? '👑 ' : ''}{p}</b> {scores[p]}
        </span>
      ))}
    </div>
  )
}
