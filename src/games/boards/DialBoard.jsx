import { useState, useEffect, useRef } from 'react'
import { useStorage, useMutation, useOthers } from '../../liveblocks.config'
import TopBar from '../../components/TopBar'
import WinnerScreen from '../../components/WinnerScreen'
import { Confetti } from '../../components/FXLayer'
import { Avatar, WaitingFor, ScoreChips } from '../../components/TalkBits'
import { useInCharge } from '../../engine/inCharge'
import { hueOf } from '../../lib/looks'
import { playSfx } from '../../lib/sfx'
import { useCalm } from '../../lib/motion'
import { DIAL_CARDS } from '../words/dialCards'
import {
  pickCard, giveClue, lockGuess, reveal, skipGiver, nextRound,
  guessersOf, keysOf, standings, pointsFor, BANDS,
} from '../rules/dialItIn'

// ── 🎯 Dial It In board ─────────────────────────────────────
// One clue-giver sees a secret spot on a scale and says a clue out loud;
// everyone else drags the needle on their own phone. Rules + storage:
// games/rules/dialItIn.js. The host's phone (or the next online one) does
// the automatic reveal and gets the skip / next buttons.

const REVEAL_MS = 1900 // the drumroll before the target appears

export default function DialBoard({ playerName: me, roomCode, onLeave }) {
  const d = useStorage((root) => root.dial)
  const seats = useStorage((root) => root.playerOrder) ?? []
  const others = useOthers()
  const online = new Set([me, ...others.map((o) => o.presence.playerId)])
  const iRun = useInCharge(me, d?.host, seats)
  const hue = (name) => hueOf(name, seats.indexOf(name))
  const phase = d?.phase
  const round = d?.round ?? 0
  const guessers = guessersOf(d)
  const guesses = keysOf(d, 'g:')
  const allIn = guessers.length > 0 && guessers.every((p) => guesses[p] != null)

  const doPick = useMutation(({ storage }, idx) => pickCard(storage, me, idx, round), [me, round])
  const doClue = useMutation(({ storage }, text) => giveClue(storage, me, text, round), [me, round])
  const doLock = useMutation(({ storage }, v) => lockGuess(storage, me, v, round), [me, round])
  const doReveal = useMutation(({ storage }) => reveal(storage, round), [round])
  const doSkip = useMutation(({ storage }) => skipGiver(storage, round), [round])
  const doNext = useMutation(({ storage }) => nextRound(storage, round), [round])

  // Everyone's locked in → reveal (one phone, after a beat).
  useEffect(() => {
    if (!iRun || phase !== 'guess' || !allIn) return
    const t = setTimeout(doReveal, 1200)
    return () => clearTimeout(t)
  }, [iRun, phase, allIn, doReveal])

  // My turn to give a clue → a ping.
  const myClueTurn = phase === 'clue' && d?.giver === me
  useEffect(() => { if (myClueTurn) playSfx('turn') }, [myClueTurn, round])

  // The reveal plays out live only if we were watching when it happened.
  const phaseKey = `${d?.roundId}:${phase}`
  const [lastKey, setLastKey] = useState(phaseKey)
  const [liveReveal, setLiveReveal] = useState(null)
  if (phaseKey !== lastKey) {
    setLastKey(phaseKey)
    setLiveReveal(phase === 'reveal' && lastKey === `${d?.roundId}:guess` ? phaseKey : null)
  }

  if (!phase) {
    return (
      <div className="game-board talk-board">
        <TopBar roomCode={roomCode} onLeave={onLeave} />
        <p className="talk-sub" style={{ marginTop: 40 }}>Shuffling the cards…</p>
      </div>
    )
  }

  if (phase === 'over') {
    const order = standings(d)
    const best = d.scores[order[0]] ?? 0
    const winners = order.filter((p) => d.scores[p] === best)
    const bulls = (p) => d.history.filter((h) => h.giver !== p && h.points?.[p] === 4).length
    return (
      <WinnerScreen
        className="talk"
        emoji="🎯"
        title={winners.length > 1 ? `${winners.join(' & ')} win!` : winners[0] === me ? 'You win! 🎉' : `${winners[0]} wins!`}
        scores={order.map((p) => ({
          name: p,
          medal: d.scores[p] === best ? '🥇' : undefined,
          detail: `${d.scores[p]} pts${bulls(p) ? ` · 🎯×${bulls(p)}` : ''}`,
        }))}
        onLeave={onLeave}
      />
    )
  }

  const card = d.card != null ? DIAL_CARDS[d.card] : null
  const isGiver = d.giver === me
  const isGuesser = guessers.includes(me)
  const hostName = online.has(d.host) ? d.host : seats.find((p) => online.has(p))

  return (
    <div className="game-board talk-board dial-board">
      <TopBar roomCode={roomCode} onLeave={onLeave} />
      <div className="talk-strip">
        <span className="talk-round">Round {round} of {d.total}</span>
        <span className="talk-cat"><Avatar name={d.giver} hue={hue} size="sm" /> {isGiver ? 'You give' : `${d.giver} gives`} the clue</span>
      </div>

      <div className="talk-main">
        {phase === 'clue' && (isGiver
          ? <GiverPick d={d} onPick={doPick} onClue={doClue} />
          : (
            <div className="talk-phase">
              <h2 className="talk-title">🤔 {d.giver} is thinking…</h2>
              <p className="talk-sub">{card ? `${d.giver} has picked a scale and is thinking of a clue. Get ready to dial it in!` : `${d.giver} is choosing a scale…`}</p>
              <Dial card={card} value={null} />
              {iRun && !online.has(d.giver) && <button className="talk-link" onClick={doSkip}>📵 {d.giver}'s phone is away — skip their turn</button>}
            </div>
          ))}

        {phase === 'guess' && (
          <div className="talk-phase">
            <ClueBanner d={d} me={me} hue={hue} />
            {isGuesser
              ? <GuessDial key={d.roundId} card={card} locked={guesses[me]} onLock={doLock} />
              : isGiver
                ? <GiverWatch d={d} card={card} />
                : <Dial card={card} value={null} />}
            <WaitingFor players={guessers} done={guesses} hue={hue} online={online} verb="locked in" allDone="Everyone's locked in… 🥁" />
            {iRun && (
              <div className="talk-host-row">
                {!allIn && Object.keys(guesses).length > 0 && <button className="talk-link" onClick={doReveal}>Reveal now ▶</button>}
                {!online.has(d.giver) && <button className="talk-link" onClick={doSkip}>Skip {d.giver}'s turn ⏭</button>}
              </div>
            )}
          </div>
        )}

        {phase === 'reveal' && (
          <RevealPhase key={d.roundId} d={d} me={me} hue={hue} card={card} live={liveReveal === phaseKey} iRun={iRun} hostName={hostName} onNext={doNext} />
        )}
      </div>
    </div>
  )
}

// ── The dial ────────────────────────────────────────────────
// A half-circle from the left word (0) to the right word (100).
//   value    — your needle (null = none); onChange makes it draggable
//   target   — draws the scoring bands round it (4 in the middle, then 3, 2)
//   needles  — [{ name, value, hue }] everyone's needles (at the reveal)
//   hidden   — bands covered until you press and hold (the clue-giver's secret)
const CX = 100, CY = 100, R = 90
const pt = (v, r = R) => {
  const a = Math.PI * (1 - v / 100)
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)]
}
function wedge(from, to) {
  const a = Math.max(0, Math.min(100, from)), b = Math.max(0, Math.min(100, to))
  if (b <= a) return ''
  const [x1, y1] = pt(a), [x2, y2] = pt(b)
  return `M${CX},${CY} L${x1.toFixed(2)},${y1.toFixed(2)} A${R},${R} 0 0 1 ${x2.toFixed(2)},${y2.toFixed(2)} Z`
}

export function Dial({ card, value, onChange, target, needles = [], showBands = target != null, bandsIn, children }) {
  const svg = useRef(null)
  const dragging = useRef(false)
  function valueAt(e) {
    const box = svg.current.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 200
    const y = ((e.clientY - box.top) / box.height) * 110
    let a = Math.atan2(CY - y, x - CX)
    if (a < 0) a = x < CX ? Math.PI : 0 // below the middle: stick to the nearest end
    return Math.round(100 * (1 - a / Math.PI))
  }
  const handlers = onChange ? {
    onPointerDown: (e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); onChange(valueAt(e)) },
    onPointerMove: (e) => { if (dragging.current) onChange(valueAt(e)) },
    onPointerUp: () => { dragging.current = false },
    onPointerCancel: () => { dragging.current = false },
  } : {}
  const bands = target == null ? [] : [
    [target - 18, target - 11, 2], [target - 11, target - 4, 3], [target - 4, target + 4, 4],
    [target + 4, target + 11, 3], [target + 11, target + 18, 2],
  ]
  return (
    <div className="dial-wrap">
      <svg ref={svg} className={`dial${onChange ? ' live' : ''}`} viewBox="0 0 200 110" {...handlers} role={onChange ? 'slider' : 'img'} aria-valuenow={value ?? undefined} aria-label={card ? `${card.left} to ${card.right}` : 'Dial'}>
        <path d={wedge(0, 100)} className="dial-face" />
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((v) => {
          const [x1, y1] = pt(v, R - 6), [x2, y2] = pt(v, R)
          return <line key={v} x1={x1} y1={y1} x2={x2} y2={y2} className="dial-tick" />
        })}
        {showBands && (
          <g className={`dial-bands${bandsIn ? ' in' : ''}`}>
            {bands.map(([a, b, p]) => <path key={`${a}-${p}`} d={wedge(a, b)} className={`dial-band b${p}`} />)}
            {bands.map(([a, b, p]) => {
              const mid = (Math.max(0, a) + Math.min(100, b)) / 2
              if (Math.min(100, b) - Math.max(0, a) < 3) return null
              const [x, y] = pt(mid, R - 12)
              return <text key={`t${a}`} x={x} y={y} className="dial-band-num">{p}</text>
            })}
          </g>
        )}
        {needles.map((n, i) => {
          const [x, y] = pt(n.value, R - 4)
          return (
            <g key={n.name} className="dial-needle other" style={{ '--hue': n.hue, '--i': i }}>
              <line x1={CX} y1={CY} x2={x} y2={y} />
              <circle cx={x} cy={y} r="6" />
              <text x={x} y={y + 2.6}>{n.name[0].toUpperCase()}</text>
            </g>
          )
        })}
        {value != null && (() => {
          const [x, y] = pt(value, R - 2)
          return (
            <g className="dial-needle mine">
              <line x1={CX} y1={CY} x2={x} y2={y} />
              <circle cx={x} cy={y} r="5" />
            </g>
          )
        })()}
        <circle cx={CX} cy={CY} r="7" className="dial-hub" />
      </svg>
      <div className="dial-ends">
        <span className="dial-end left">← {card?.left ?? '?'}</span>
        <span className="dial-end right">{card?.right ?? '?'} →</span>
      </div>
      {children}
    </div>
  )
}

// The clue-giver's secret: bands only show while you press and hold.
function SecretDial({ card, target }) {
  const [shown, setShown] = useState(false)
  const show = (e) => { e.preventDefault(); setShown(true) }
  const hide = () => setShown(false)
  return (
    <div
      className={`secret-dial hold-card${shown ? ' shown' : ''}`}
      onPointerDown={show} onPointerUp={hide} onPointerLeave={hide} onPointerCancel={hide}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Dial card={card} value={null} target={target} showBands={shown} bandsIn />
      {!shown && <div className="secret-dial-cover">👆 Press &amp; hold to see the target</div>}
    </div>
  )
}

// ── Clue-giver: pick a scale, think, say it ─────────────────
function GiverPick({ d, onPick, onClue }) {
  const [text, setText] = useState('')
  const card = d.card != null ? DIAL_CARDS[d.card] : null
  return (
    <div className="talk-phase">
      <h2 className="talk-title">🎯 You give the clue!</h2>
      <p className="talk-sub">Pick a scale. Then hold the dial to see the secret target, and think of ONE thing that belongs right there.</p>
      <div className="dial-choices">
        {d.choices.map((i) => (
          <button key={i} className={`dial-choice${d.card === i ? ' on' : ''}`} onClick={() => { onPick(i); playSfx('pop') }}>
            <span>{DIAL_CARDS[i].left}</span><span className="dial-choice-arrow">↔</span><span>{DIAL_CARDS[i].right}</span>
          </button>
        ))}
      </div>
      {card && (
        <>
          <SecretDial card={card} target={d.target} />
          <p className="talk-sub small">e.g. Cold ↔ Hot, target near Hot: “a cup of tea”. No numbers, no pointing! 🤐</p>
          <input className="clue-input talk-wide" value={text} maxLength={40} placeholder="Type your clue too (optional)" onChange={(e) => setText(e.target.value)} />
          <button className="big-btn create-btn talk-wide" onClick={() => onClue(text)}>📣 I've said my clue!</button>
        </>
      )}
    </div>
  )
}

// The clue-giver while everyone guesses: their secret dial + no hints!
function GiverWatch({ d, card }) {
  return (
    <>
      <p className="talk-sub">Everyone's dialling in… no hints, no faces! 🤐</p>
      <SecretDial card={card} target={d.target} />
    </>
  )
}

function ClueBanner({ d, me, hue }) {
  return (
    <div className="dial-clue" style={{ '--hue': hue(d.giver) }}>
      <Avatar name={d.giver} hue={hue} />
      <div>
        <div className="dial-clue-who">{d.giver === me ? 'Your clue' : `${d.giver}'s clue`}</div>
        <div className="dial-clue-text">{d.clue ? `“${d.clue}”` : '🗣️ said out loud'}</div>
      </div>
    </div>
  )
}

// ── Guessers: drag your needle, lock it in ──────────────────
function GuessDial({ card, locked, onLock }) {
  const [value, setValue] = useState(locked ?? 50)
  const isLocked = locked != null
  return (
    <>
      <Dial card={card} value={isLocked ? locked : value} onChange={isLocked ? undefined : setValue} />
      {isLocked ? (
        <div className="answer-locked">
          <span>🔒 Locked in!</span>
          <button className="talk-link" onClick={() => { setValue(locked); onLock(null) }}>Change</button>
        </div>
      ) : (
        <>
          <p className="talk-sub small">Drag the needle to where you think the clue belongs.</p>
          <button className="big-btn create-btn talk-wide" onClick={() => { onLock(value); playSfx('pop') }}>🔒 Lock it in</button>
        </>
      )}
    </>
  )
}

// ── The reveal ──────────────────────────────────────────────
function RevealPhase({ d, me, hue, card, live, iRun, hostName, onNext }) {
  const calm = useCalm()
  const [bandsIn, setBandsIn] = useState(!live || calm)
  const guesses = keysOf(d, 'g:')
  useEffect(() => {
    if (!live || calm) return
    playSfx('snapdrum')
    const t = setTimeout(() => {
      setBandsIn(true)
      playSfx(Object.values(d.points ?? {}).includes(4) ? 'fanfare' : 'ding')
    }, REVEAL_MS)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once per reveal

  const needles = Object.entries(guesses).map(([name, value]) => ({ name, value, hue: hue(name) }))
  const rows = Object.keys(guesses).sort((a, b) => Math.abs(guesses[a] - d.target) - Math.abs(guesses[b] - d.target))
  const bull = rows.some((p) => d.points[p] === 4)
  const last = d.round >= d.total
  return (
    <div className="talk-phase">
      {bandsIn && bull && <Confetti count={50} />}
      <h2 className="talk-title">{bandsIn ? (bull ? '🎯 BULLSEYE!' : '🎯 The target was…') : '🥁 And the target is…'}</h2>
      <ClueBanner d={d} me={me} hue={hue} />
      <Dial card={card} value={null} target={d.target} needles={needles} showBands={bandsIn} bandsIn={bandsIn} />

      {bandsIn && (
        <>
          <div className="vote-results">
            {rows.map((p) => {
              const pts = d.points[p] ?? 0
              return (
                <div key={p} className="vote-result" style={{ '--hue': hue(p) }}>
                  <Avatar name={p} hue={hue} size="sm" />
                  <span className="vr-name">{p === me ? 'You' : p}</span>
                  <span className="vr-voted">{BANDS.find((b) => b.points === pointsFor(guesses[p], d.target))?.name ?? 'Missed!'}</span>
                  <span className={`vr-pts${pts ? ' plus' : ''}`}>{pts ? `+${pts}` : '0'}</span>
                </div>
              )
            })}
            <div className="vote-result giver" style={{ '--hue': hue(d.giver) }}>
              <Avatar name={d.giver} hue={hue} size="sm" />
              <span className="vr-name">{d.giver === me ? 'You' : d.giver} 📣</span>
              <span className="vr-voted">clue-giver (average)</span>
              <span className={`vr-pts${d.points[d.giver] ? ' plus' : ''}`}>{d.points[d.giver] ? `+${d.points[d.giver]}` : '0'}</span>
            </div>
          </div>
          <ScoreChips scores={d.scores} me={me} hue={hue} />
          {iRun ? (
            <button className="big-btn create-btn talk-wide" onClick={onNext}>{last ? '🏆 Final scores' : `▶ Round ${d.round + 1}`}</button>
          ) : (
            <p className="talk-sub">Waiting for {hostName ?? 'the host'} to start the next round…</p>
          )}
        </>
      )}
    </div>
  )
}
