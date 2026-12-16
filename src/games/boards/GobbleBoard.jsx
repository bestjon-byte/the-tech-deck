import { useState, useEffect, useRef } from 'react'
import { useStorage, useMutation, useOthers } from '../../liveblocks.config'
import TopBar from '../../components/TopBar'
import WinnerScreen from '../../components/WinnerScreen'
import { Confetti } from '../../components/FXLayer'
import { Avatar, ScoreChips } from '../../components/TalkBits'
import { useInCharge } from '../../engine/inCharge'
import { hueOf } from '../../lib/looks'
import { playSfx } from '../../lib/sfx'
import { getCategory } from '../words/gobblePhrases'
import {
  giveHint, award, changeWinner, nextPhrase,
  phraseOf, guessersOf, judgeFor, hintFor, standings, POINTS, PER_TURN,
} from '../rules/gobbledygook'

// ── 🤪 Gobbledygook board ───────────────────────────────────
// Everyone reads the nonsense words out loud until they hear the real phrase
// and shout it. Only the judge's phone has the answer (hold to see); they tap
// whoever shouted it first. Rules + storage: games/rules/gobbledygook.js.
// Clocks are counted on each phone from when IT saw the phrase (no clock sync).

const GRACE = 10 // seconds after time's up before the in-charge phone says "nobody"

// Seconds since this component appeared (remount it to restart the clock).
function useElapsed() {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const t0 = Date.now()
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 250)
    return () => clearInterval(id)
  }, [])
  return elapsed
}

export default function GobbleBoard({ playerName: me, roomCode, onLeave }) {
  const g = useStorage((root) => root.gobble)
  const seats = useStorage((root) => root.playerOrder) ?? []
  const others = useOthers()
  const online = new Set([me, ...others.map((o) => o.presence.playerId)])
  const iRun = useInCharge(me, g?.host, seats)
  const hue = (name) => hueOf(name, seats.indexOf(name))
  const phase = g?.phase
  const n = g?.n ?? 0

  const doHint = useMutation(({ storage }) => giveHint(storage, me, n), [me, n])
  const doAward = useMutation(({ storage }, who) => award(storage, me, who, n), [me, n])
  const doForce = useMutation(({ storage }) => award(storage, me, null, n, { force: true }), [me, n])
  const doChange = useMutation(({ storage }, who) => changeWinner(storage, me, who, n), [me, n])
  const doNext = useMutation(({ storage }) => nextPhrase(storage, n), [n])

  // A new judging turn for me → a ping.
  const myFirst = phase === 'play' && g?.judge === me && (n - 1) % PER_TURN === 0
  useEffect(() => { if (myFirst) playSfx('turn') }, [myFirst, n])

  // The result plays its sound + confetti only if we were watching when it happened.
  const phaseKey = `${g?.roundId}:${phase}`
  const [lastKey, setLastKey] = useState(phaseKey)
  const [live, setLive] = useState(null)
  if (phaseKey !== lastKey) {
    setLastKey(phaseKey)
    setLive(phase === 'result' && lastKey === `${g?.roundId}:play` ? phaseKey : null)
  }

  if (!phase) {
    return (
      <div className="game-board talk-board">
        <TopBar roomCode={roomCode} onLeave={onLeave} />
        <p className="talk-sub" style={{ marginTop: 40 }}>Shuffling the phrases…</p>
      </div>
    )
  }

  if (phase === 'over') {
    const order = standings(g)
    const best = g.scores[order[0]] ?? 0
    const winners = order.filter((p) => g.scores[p] === best)
    const got = (p) => g.history.filter((h) => h.winner === p).length
    return (
      <WinnerScreen
        className="talk"
        emoji="🤪"
        title={best === 0 ? 'Nobody got a single one! 🤪' : winners.length > 1 ? `${winners.join(' & ')} win!` : winners[0] === me ? 'You win! 🎉' : `${winners[0]} wins!`}
        scores={order.map((p) => ({
          name: p,
          medal: best > 0 && g.scores[p] === best ? '🥇' : undefined,
          detail: `${g.scores[p]} pts · got ${got(p)}`,
        }))}
        onLeave={onLeave}
      />
    )
  }

  const isJudge = g.judge === me
  const cat = getCategory(g.settings?.category)

  return (
    <div className="game-board talk-board gob-board">
      <TopBar roomCode={roomCode} onLeave={onLeave} />
      <div className="talk-strip">
        <span className="talk-round">{g.n} of {g.total}</span>
        <span className="talk-cat"><Avatar name={g.judge} hue={hue} size="sm" /> {isJudge ? "You're" : `${g.judge} is`} the judge</span>
        <span className="talk-round">{cat.emoji}</span>
      </div>

      <div className="talk-main">
        {phase === 'play' && (
          <PlayPhase
            key={g.roundId} g={g} me={me} hue={hue} online={online} iRun={iRun}
            onHint={doHint} onAward={doAward} onForce={doForce}
          />
        )}
        {phase === 'result' && (
          <ResultPhase
            key={g.roundId} g={g} me={me} hue={hue} online={online} iRun={iRun}
            live={live === phaseKey} onChange={doChange} onNext={doNext}
          />
        )}
      </div>
    </div>
  )
}

function Clock({ left }) {
  if (left == null) return null
  const t = Math.max(0, left)
  return <div className={`scrib-clock${t <= 10 ? ' low' : ''}`}>⏱️ {t > 0 ? `${t}s` : "Time's up!"}</div>
}

// The nonsense words, nice and big.
function GobCard({ g, small }) {
  const p = phraseOf(g)
  return (
    <div className={`gob-card${small ? ' small' : ''}`}>
      <div className="gob-words">{p?.gob}</div>
      {g.hint && <div className="gob-hint">💡 {hintFor(p?.real ?? '')}</div>}
    </div>
  )
}

// The judge's secret: the real phrase shows only while you press and hold.
function HoldAnswer({ real }) {
  const [shown, setShown] = useState(false)
  const show = (e) => { e.preventDefault(); setShown(true) }
  const hide = () => setShown(false)
  return (
    <div
      className={`hold-card secret-card gob-secret${shown ? ' shown' : ''}`}
      onPointerDown={show} onPointerUp={hide} onPointerLeave={hide} onPointerCancel={hide}
      onContextMenu={(e) => e.preventDefault()}
      role="button" aria-label="Hold to see the answer"
    >
      {shown ? (
        <div className="hold-inside">
          <div className="secret-label">The answer</div>
          <div className="secret-word">{real}</div>
        </div>
      ) : (
        <div className="hold-cover">
          <div className="hold-text">👆 Hold to see the answer</div>
          <div className="hold-small">Keep it hidden — it's YOUR secret!</div>
        </div>
      )}
    </div>
  )
}

// ── Everyone shouts, the judge decides ──────────────────────
function PlayPhase({ g, me, hue, online, iRun, onHint, onAward, onForce }) {
  const secs = g.settings?.timer || null
  const elapsed = useElapsed()
  const left = secs == null ? null : secs - elapsed
  const isJudge = g.judge === me
  const guessers = guessersOf(g)
  const judgeAway = !online.has(g.judge)
  const p = phraseOf(g)

  // Time's well and truly up and the judge hasn't said → the in-charge phone moves on.
  const fired = useRef(false)
  useEffect(() => {
    if (fired.current || !iRun || left == null || left > -GRACE) return
    fired.current = true
    onForce()
  }, [iRun, left, onForce])

  // Clock running low → a tick.
  useEffect(() => { if (left === 10) playSfx('pop') }, [left])

  if (isJudge) {
    return (
      <div className="talk-phase">
        <h2 className="talk-title small">🧑‍⚖️ You're the judge!</h2>
        <HoldAnswer real={p?.real} />
        <p className="talk-sub small">Everyone else sees this. Listen for the real thing!</p>
        <GobCard g={g} small />
        <Clock left={left} />
        <div className="gob-who">Who shouted it first?</div>
        <div className="gob-names">
          {guessers.map((name) => (
            <button key={name} className="gob-name" style={{ '--hue': hue(name) }} onClick={() => { onAward(name); playSfx('pop') }}>
              <Avatar name={name} hue={hue} size="sm" online={online.has(name)} />
              <span>{name}</span>
            </button>
          ))}
        </div>
        <div className="talk-host-row">
          {!g.hint && <button className="talk-link" onClick={() => { onHint(); playSfx('pop') }}>💡 Give a hint (worth {POINTS.hinted} instead of {POINTS.clean})</button>}
          <button className="talk-link" onClick={() => onAward(null)}>🤷 Nobody got it</button>
        </div>
      </div>
    )
  }

  return (
    <div className="talk-phase">
      <h2 className="talk-title small">🗣️ Say it OUT LOUD!</h2>
      <GobCard g={g} />
      <Clock left={left} />
      <p className="talk-sub">Say it again… faster… <b>SHOUT</b> the real thing when you hear it! {g.judge} decides who was first.</p>
      {g.hint && <p className="talk-sub small">💡 Hint given — it's worth {POINTS.hinted} point now.</p>}
      {iRun && judgeAway && (
        <div className="talk-host-row">
          <button className="talk-link" onClick={onForce}>📵 {g.judge}'s phone is away — show the answer</button>
        </div>
      )}
    </div>
  )
}

// ── The answer ──────────────────────────────────────────────
function ResultPhase({ g, me, hue, online, iRun, live, onChange, onNext }) {
  const [fixing, setFixing] = useState(false)
  const p = phraseOf(g)
  const isJudge = g.judge === me
  const last = g.n >= g.total
  const nextJudge = last ? null : judgeFor(g.order, g.n + 1)
  const newJudge = nextJudge && nextJudge !== g.judge
  // The next phrase's judge starts it (so they're ready); the in-charge phone can too.
  const nextOnline = nextJudge && online.has(nextJudge)
  const canNext = last ? (isJudge || iRun) : (nextJudge === me || iRun || (!nextOnline && isJudge))

  useEffect(() => {
    if (live) playSfx(g.winner ? 'fanfare' : 'sad')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once per result

  return (
    <div className="talk-phase">
      {live && g.winner && <Confetti count={45} />}
      <h2 className="talk-title">{g.winner ? (g.winner === me ? '🎉 You got it!' : `🎉 ${g.winner} got it!`) : '😵 Nobody got it!'}</h2>
      <div className="gob-answer">
        <div className="secret-label">The answer was</div>
        <div className="gob-answer-real">{p?.real}</div>
        <div className="gob-answer-gob">“{p?.gob}”</div>
      </div>
      {g.winner && <p className="talk-sub">+{g.pts} for {g.winner === me ? 'you' : g.winner}{g.hint ? ' (after the 💡 hint)' : ''}</p>}

      {isJudge && (fixing ? (
        <div className="gob-fix">
          <div className="gob-who">Who really got it?</div>
          <div className="gob-names">
            {guessersOf(g).map((name) => (
              <button key={name} className={`gob-name${g.winner === name ? ' on' : ''}`} style={{ '--hue': hue(name) }} onClick={() => { onChange(name); setFixing(false) }}>
                <Avatar name={name} hue={hue} size="sm" />
                <span>{name}</span>
              </button>
            ))}
            <button className={`gob-name${g.winner == null ? ' on' : ''}`} onClick={() => { onChange(null); setFixing(false) }}>🤷 <span>Nobody</span></button>
          </div>
        </div>
      ) : (
        <button className="talk-link" onClick={() => setFixing(true)}>↩️ Oops — wrong person?</button>
      ))}

      <ScoreChips scores={g.scores} me={me} hue={hue} />

      {canNext ? (
        <button className="big-btn create-btn talk-wide" onClick={onNext}>
          {last ? '🏆 Final scores' : nextJudge === me ? (newJudge ? "🧑‍⚖️ I'm the judge — go!" : '▶ Next phrase') : newJudge ? `▶ Next: ${nextJudge} judges` : '▶ Next phrase'}
        </button>
      ) : (
        <p className="talk-sub">{newJudge ? `${nextJudge} is the judge next — waiting for them to start…` : `Waiting for ${g.judge} to start the next one…`}</p>
      )}
    </div>
  )
}
