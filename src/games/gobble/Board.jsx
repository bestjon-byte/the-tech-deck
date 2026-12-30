import { useTalk, usePhaseChange } from '../../engine/talkBoard'
import { useState, useEffect, useRef } from 'react'
import { useStorage, useMutation } from '../../liveblocks.config'
import TopBar from '../../components/TopBar'
import { Confetti } from '../../components/FXLayer'
import { Avatar, ScoreChips, Clock, HoldToPeek, TalkLoading, TalkWinner } from '../../components/TalkBits'
import { useElapsed } from '../../lib/gameClock'
import { playSfx } from '../../lib/sfx'
import { getCategory } from './phrases'
import {
  giveHint, award, changeWinner, nextPhrase,
  phraseOf, guessersOf, judgeFor, hintFor, POINTS, PER_TURN,
} from './rules'

// ── 🤪 Gobbledygook board ───────────────────────────────────
// Everyone reads the nonsense words out loud until they hear the real phrase
// and shout it. Only the judge's phone has the answer (hold to see); they tap
// whoever shouted it first. Rules + storage: games/rules/gobbledygook.js.
// Clocks are counted on each phone from when IT saw the phrase (no clock sync).

const GRACE = 10 // seconds after time's up before the in-charge phone says "nobody"

export default function GobbleBoard({ playerName: me }) {
  const g = useStorage((root) => root.gobble)
  const { online, iRun, hue } = useTalk(me, g?.host)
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
  const { from } = usePhaseChange(g?.roundId, phase)
  const live = phase === 'result' && !!from?.sameRound && from.phase === 'play'

  if (!phase) {
    return <TalkLoading>Shuffling the phrases…</TalkLoading>
  }

  if (phase === 'over') {
    const got = (p) => g.history.filter((h) => h.winner === p).length
    return (
      <TalkWinner
        s={g} me={me} emoji="🤪"
        nobody={'Nobody got a single one! 🤪'}
        detail={(p) => `${g.scores[p]} pts · got ${got(p)}`}
      />
    )
  }

  const isJudge = g.judge === me
  const cat = getCategory(g.settings?.category)

  return (
    <div className="game-board talk-board gob-board">
      <TopBar />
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
            live={live} onChange={doChange} onNext={doNext}
          />
        )}
      </div>
    </div>
  )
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
  return (
    <HoldToPeek
      className="secret-card gob-secret" label="Hold to see the answer"
      cover={
        <div className="hold-cover">
          <div className="hold-text">👆 Hold to see the answer</div>
          <div className="hold-small">Keep it hidden — it's YOUR secret!</div>
        </div>
      }
    >
      <div className="secret-label">The answer</div>
      <div className="secret-word">{real}</div>
    </HoldToPeek>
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
