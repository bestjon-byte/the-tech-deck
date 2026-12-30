import { useState, useEffect, useRef, useMemo, useCallback, useImperativeHandle } from 'react'
import { useStorage, useMutation, useOthers } from '../../liveblocks.config'
import TopBar from '../../components/TopBar'
import WinnerScreen from '../../components/WinnerScreen'
import { Confetti } from '../../components/FXLayer'
import { Avatar, WaitingFor, ScoreChips } from '../../components/TalkBits'
import { useInCharge } from '../../engine/inCharge'
import { hueOf } from '../../lib/looks'
import { playSfx } from '../../lib/sfx'
import { useSendInk } from '../../lib/liveInk'
import { useElapsed } from '../../lib/gameClock'
import { useLaughMic, useNoise } from '../../lib/laughMeter'
import { suggestions } from '../words/scribblePrompts'
import {
  submitPage, nextStep, fillMissing, showNext, reactPage, setMic, setNoise, nextRound,
  kindOf, bookOf, workerOf, entryOf, pagesOf, doneThisStep, reactsFor, sameWords, standings,
  REACTIONS, TIMERS, MAX_TEXT, MAX_INK, encodeInk, decodeInk,
} from '../rules/scribble'

// ── 🖍️ Scribble Whispers board ──────────────────────────────
// Write → draw → guess → draw … each chain moves one phone along per step,
// then the SHOW reveals every chain page by page. Rules + storage:
// games/rules/scribble.js. The host's phone (or the next online one) moves
// the steps on, fills blank pages when the clock runs out, and runs the show
// if a chain's owner has gone.

const GRACE = 6 // seconds after the clock hits 0 before the host fills in blank pages

export default function ScribbleBoard({ playerName: me, roomCode, onLeave }) {
  const d = useStorage((root) => root.scribble)
  const seats = useStorage((root) => root.playerOrder) ?? []
  const others = useOthers()
  const online = new Set([me, ...others.map((o) => o.presence.playerId)])
  const iRun = useInCharge(me, d?.host, seats)
  const hue = (name) => hueOf(name, seats.indexOf(name))
  const phase = d?.phase
  const round = d?.round ?? 0

  const doSubmit = useMutation(({ storage }, value, step) => submitPage(storage, me, value, round, step), [me, round])
  const doNextStep = useMutation(({ storage }, step) => nextStep(storage, round, step), [round])
  const doFill = useMutation(({ storage }, step) => fillMissing(storage, round, step), [round])
  const doShowNext = useMutation(({ storage }, book, upto) => showNext(storage, round, book, upto), [round])
  const doReact = useMutation(({ storage }, book, step, id) => reactPage(storage, me, round, book, step, id), [me, round])
  const doMic = useMutation(({ storage }, on) => setMic(storage, me, round, on), [me, round])
  const doNoise = useMutation(({ storage }, book, step, level) => setNoise(storage, me, round, book, step, level), [me, round])
  const doNextRound = useMutation(({ storage }) => nextRound(storage, round), [round])

  if (!phase) {
    return (
      <div className="game-board talk-board">
        <TopBar roomCode={roomCode} onLeave={onLeave} />
        <p className="talk-sub" style={{ marginTop: 40 }}>Sharpening the crayons…</p>
      </div>
    )
  }

  if (phase === 'over') {
    const order = standings(d)
    const best = d.scores[order[0]] ?? 0
    const winners = order.filter((p) => d.scores[p] === best)
    const sum = (p, what) => d.history.reduce((n, h) => n + (h[what]?.[p] ?? 0), 0)
    return (
      <WinnerScreen
        className="talk"
        emoji="🖍️"
        title={best === 0 ? 'Everyone wins! 🎨' : winners.length > 1 ? `${winners.join(' & ')} win!` : winners[0] === me ? 'You win! 🎉' : `${winners[0]} wins!`}
        scores={order.map((p) => ({
          name: p,
          medal: best > 0 && d.scores[p] === best ? '🥇' : undefined,
          detail: `${d.scores[p]} pt${d.scores[p] === 1 ? '' : 's'}${sum(p, 'reacts') ? ` · 😂 ${sum(p, 'reacts')}` : ''}${sum(p, 'laughs') ? ` · 🔊 ${sum(p, 'laughs')}` : ''}`,
        }))}
        onLeave={onLeave}
      />
    )
  }

  return (
    <div className="game-board talk-board scribble-board">
      <TopBar roomCode={roomCode} onLeave={onLeave} />
      <div className="talk-strip">
        <span className="talk-round">{d.total > 1 ? `Round ${round} of ${d.total}` : 'Scribble Whispers'}</span>
        <span className="talk-cat">
          {phase === 'play' ? `Step ${d.step + 1} of ${d.steps} · ${STEP_NAME[kindOf(d.step)]}` : phase === 'show' ? '🎬 The show' : '🏆 Scores'}
        </span>
      </div>
      <div className="talk-main">
        {phase === 'play' && (
          <PlayStep
            key={`${d.roundId}:${d.step}`}
            d={d} me={me} hue={hue} online={online} iRun={iRun}
            onSubmit={doSubmit} onNextStep={doNextStep} onFill={doFill}
          />
        )}
        {phase === 'show' && (
          <ShowPhase d={d} me={me} hue={hue} online={online} iRun={iRun} onNext={doShowNext} onReact={doReact} onMic={doMic} onNoise={doNoise} />
        )}
        {phase === 'scores' && (
          <RoundScores d={d} me={me} hue={hue} online={online} iRun={iRun} onNext={doNextRound} />
        )}
      </div>
    </div>
  )
}

const STEP_NAME = { write: '✍️ Write', draw: '🖍️ Draw', guess: '🤔 Guess' }

// ── One step of the chain (remounts every step, so the clock restarts) ──
function PlayStep({ d, me, hue, online, iRun, onSubmit, onNextStep, onFill }) {
  const step = d.step
  const kind = kindOf(step)
  const secs = TIMERS[d.settings?.timer]?.[kind] ?? null
  const elapsed = useElapsed()
  const left = secs == null ? null : secs - elapsed

  const done = doneThisStep(d)
  const allIn = d.chain.every((p) => done[p])
  const book = bookOf(d.chain, me, step)
  const mine = book >= 0 ? entryOf(d, book, step) : null
  const prev = book >= 0 && step > 0 ? entryOf(d, book, step - 1) : null

  // A new page to do → a ping (not on the first step: everyone just pressed Start).
  useEffect(() => { if (step > 0) playSfx('turn') }, [step])

  // Everyone's handed in → pass the chains along (one phone).
  useEffect(() => {
    if (!iRun || !allIn) return
    const t = setTimeout(() => onNextStep(step), 700)
    return () => clearTimeout(t)
  }, [iRun, allIn, step, onNextStep])

  // The clock ran out a while ago and someone's still missing → blank pages, move on.
  const overdue = left != null && left <= -GRACE
  useEffect(() => { if (iRun && overdue && !allIn) onFill(step) }, [iRun, overdue, allIn, step, onFill])

  const waiting = d.chain.filter((p) => !done[p])
  const stragglersAway = waiting.length > 0 && waiting.every((p) => !online.has(p))
  const canHurry = iRun && waiting.length > 0 && waiting.length < d.chain.length && (stragglersAway || (secs == null && elapsed >= 45))

  const hostRow = canHurry && (
    <div className="talk-host-row">
      <button className="talk-link" onClick={() => onFill(step)}>⏭ Move on without {waiting.join(' & ')}</button>
    </div>
  )

  if (book < 0) {
    return (
      <div className="talk-phase">
        <h2 className="talk-title">👀 Watching</h2>
        <p className="talk-sub">You joined after this round started — you're in from the next one!</p>
        <WaitingFor players={d.chain} done={done} hue={hue} online={online} verb="done" allDone="Passing them on…" />
      </div>
    )
  }

  if (mine) {
    const next = workerOf(d.chain, book, step + 1)
    return (
      <div className="talk-phase">
        <div className="scrib-sent">✅</div>
        <h2 className="talk-title small">{step + 1 < d.steps ? `Sent! It goes to ${next === me ? 'you' : next} next` : 'Sent! That chain is finished'}</h2>
        {left != null && <Clock left={left} />}
        <WaitingFor players={d.chain} done={done} hue={hue} online={online} verb="done" allDone={step + 1 < d.steps ? 'Passing them on… 📨' : 'Getting the show ready… 🎬'} />
        {hostRow}
      </div>
    )
  }

  const timeUp = left != null && left <= 0
  const submit = (value) => onSubmit(value, step)
  return (
    <div className="talk-phase">
      {left != null && <Clock left={left} />}
      {kind === 'write' && <WritePage timeUp={timeUp} onSubmit={submit} />}
      {kind === 'draw' && <DrawPage inkKey={`${d.roundId}:${step}`} prev={prev} from={prev?.by} me={me} hue={hue} timeUp={timeUp} onSubmit={submit} />}
      {kind === 'guess' && <GuessPage prev={prev} from={prev?.by} hue={hue} timeUp={timeUp} onSubmit={submit} />}
      {hostRow}
    </div>
  )
}

function Clock({ left }) {
  const s = Math.max(0, left)
  return <div className={`scrib-clock${s <= 10 ? ' low' : ''}`}>⏱️ {s > 0 ? `${s}s` : "Time's up!"}</div>
}

// Hand in automatically when the clock runs out (once).
function useTimeUp(timeUp, fire) {
  const fired = useRef(false)
  useEffect(() => {
    if (!timeUp || fired.current) return
    fired.current = true
    fire()
  }, [timeUp]) // eslint-disable-line react-hooks/exhaustive-deps -- once, with the draft as it is now
}

// ── ✍️ Step 1: start your chain ─────────────────────────────
function WritePage({ timeUp, onSubmit }) {
  const [text, setText] = useState('')
  const [ideas, setIdeas] = useState(() => suggestions(3))
  useTimeUp(timeUp, () => onSubmit(text.trim() || ideas[0]))
  return (
    <>
      <h2 className="talk-title">✍️ Start your chain</h2>
      <p className="talk-sub">Write something silly for the next person to DRAW. Keep it short and drawable!</p>
      <input className="clue-input talk-wide" value={text} maxLength={MAX_TEXT} placeholder="e.g. A cat driving a bus" onChange={(e) => setText(e.target.value)} />
      <div className="scrib-ideas">
        {ideas.map((t) => <button key={t} className="scrib-idea" onClick={() => { setText(t); playSfx('pop') }}>{t}</button>)}
        <button className="scrib-idea dice" aria-label="More ideas" onClick={() => setIdeas(suggestions(3, Math.random, ideas))}>🎲</button>
      </div>
      <button className="big-btn create-btn talk-wide" disabled={!text.trim()} onClick={() => { onSubmit(text); playSfx('pop') }}>📨 Pass it on</button>
    </>
  )
}

// ── 🖍️ Draw the words you were handed ───────────────────────
function DrawPage({ inkKey, prev, from, me, hue, timeUp, onSubmit }) {
  const pad = useRef(null)
  const [hasInk, setHasInk] = useState(false)
  useSendInk(me, inkKey, useCallback(() => pad.current?.ink(), [])) // 📺 the TV watches you draw
  useTimeUp(timeUp, () => onSubmit(pad.current?.ink() ?? ''))
  const lost = !prev || prev.skipped || !prev.text || prev.text === '???'
  return (
    <>
      <div className="scrib-prompt" style={{ '--hue': from ? hue(from) : 0 }}>
        <div className="scrib-prompt-who">{from && <Avatar name={from} hue={hue} size="sm" />} {from === me ? 'You' : from ?? '?'} {lost ? 'had no idea!' : prev.auto ? 'ran out of time — 🎲 random idea' : 'says'} — draw this:</div>
        <div className="scrib-prompt-text">{lost ? 'Anything you like 🤷' : `“${prev.text}”`}</div>
      </div>
      <DrawPad ref={pad} onInk={setHasInk} />
      <p className="talk-sub small">No letters or numbers — just drawing! ✏️</p>
      <button className="big-btn create-btn talk-wide" disabled={!hasInk} onClick={() => { onSubmit(pad.current.ink()); playSfx('pop') }}>📨 Done — pass it on</button>
    </>
  )
}

// ── 🤔 Say what the drawing is ──────────────────────────────
function GuessPage({ prev, from, hue, timeUp, onSubmit }) {
  const [text, setText] = useState('')
  useTimeUp(timeUp, () => onSubmit(text.trim() || '???'))
  const blank = !prev || prev.skipped || !prev.ink
  return (
    <>
      <h2 className="talk-title small">🤔 What on earth is this?</h2>
      <div className="scrib-from">{from && <Avatar name={from} hue={hue} size="sm" />} drawn by {from ?? '?'}</div>
      {blank ? <div className="scrib-blank">😶 They ran out of time — make something up!</div> : <Ink ink={prev.ink} />}
      <input className="clue-input talk-wide" value={text} maxLength={MAX_TEXT} placeholder="It's a…" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) onSubmit(text) }} />
      <button className="big-btn create-btn talk-wide" disabled={!text.trim()} onClick={() => { onSubmit(text); playSfx('pop') }}>📨 Pass it on</button>
    </>
  )
}

// ── The drawing pad ─────────────────────────────────────────
// 300×300 grid. A drawing is stored as "colour,width,x,y,x,y…;…" (whole
// numbers) so it's small enough to send through Liveblocks in one go.
const COLORS = ['#1b1b1f', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#6d4c41', '#f48fb1', '#ffffff']
const WIDTHS = [3, 7, 16]
const SIZE = 300
const ERASER = COLORS.length - 1

function pathOf(pts) {
  let d = `M${pts[0]} ${pts[1]}`
  if (pts.length === 2) return `${d} L${pts[0]} ${pts[1]}` // a dot
  for (let i = 2; i < pts.length; i += 2) d += ` L${pts[i]} ${pts[i + 1]}`
  return d
}
function Strokes({ strokes }) {
  return strokes.map((s, i) => (
    <path key={i} d={pathOf(s.pts)} stroke={COLORS[s.c] ?? COLORS[0]} strokeWidth={WIDTHS[s.w] ?? WIDTHS[1]} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  ))
}

export function Ink({ ink, small }) {
  const strokes = useMemo(() => decodeInk(ink), [ink])
  return (
    <svg className={`scrib-canvas${small ? ' small' : ''}`} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="A drawing">
      <rect width={SIZE} height={SIZE} fill="#fff" />
      <Strokes strokes={strokes} />
    </svg>
  )
}

// Characters a point costs in the stored drawing (roughly) — stop before MAX_INK.
const MAX_POINTS = Math.floor(MAX_INK / 8)

function DrawPad({ ref, onInk }) {
  const svg = useRef(null)
  const [strokes, setStrokes] = useState([])
  const [live, setLive] = useState(null) // the stroke being drawn right now
  const [color, setColor] = useState(0)
  const [width, setWidth] = useState(1)
  const [full, setFull] = useState(false)
  const pointer = useRef(null)
  const cur = useRef(null)
  const points = strokes.reduce((n, s) => n + s.pts.length / 2, 0)

  useImperativeHandle(ref, () => ({ ink: () => encodeInk(cur.current ? [...strokes, cur.current] : strokes) }), [strokes])
  useEffect(() => { onInk?.(strokes.length > 0) }, [strokes, onInk])

  const at = (e) => {
    const box = svg.current.getBoundingClientRect()
    const x = Math.round(((e.clientX - box.left) / box.width) * SIZE)
    const y = Math.round(((e.clientY - box.top) / box.height) * SIZE)
    return [Math.max(0, Math.min(SIZE, x)), Math.max(0, Math.min(SIZE, y))]
  }
  const down = (e) => {
    if (pointer.current != null) return // one finger at a time
    if (points >= MAX_POINTS) { setFull(true); return }
    e.preventDefault()
    pointer.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    cur.current = { c: color, w: width, pts: at(e) }
    setLive({ ...cur.current })
  }
  const move = (e) => {
    if (e.pointerId !== pointer.current || !cur.current) return
    const [x, y] = at(e)
    const p = cur.current.pts
    const dx = x - p[p.length - 2], dy = y - p[p.length - 1]
    if (dx * dx + dy * dy < 9) return // ignore tiny wiggles: smaller drawings
    if (points + p.length / 2 >= MAX_POINTS) { setFull(true); return up(e) }
    cur.current = { ...cur.current, pts: [...p, x, y] }
    setLive(cur.current)
  }
  const up = (e) => {
    if (e.pointerId !== pointer.current) return
    pointer.current = null
    const s = cur.current
    cur.current = null
    setLive(null)
    if (s) setStrokes((all) => [...all, s])
  }

  return (
    <div className="scrib-pad">
      <svg
        ref={svg} className="scrib-canvas live" viewBox={`0 0 ${SIZE} ${SIZE}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
      >
        <rect width={SIZE} height={SIZE} fill="#fff" />
        <Strokes strokes={strokes} />
        {live && <Strokes strokes={[live]} />}
      </svg>
      {full && <div className="scrib-full">Out of ink! 🖍️ Undo something or hand it in.</div>}
      <div className="scrib-colors">
        {COLORS.map((c, i) => (
          <button
            key={c} className={`scrib-color${color === i ? ' on' : ''}${i === ERASER ? ' eraser' : ''}`}
            style={{ '--c': c }} aria-label={i === ERASER ? 'Rubber' : `Colour ${i + 1}`}
            onClick={() => setColor(i)}
          >{i === ERASER ? '🧽' : ''}</button>
        ))}
      </div>
      <div className="scrib-tools">
        {WIDTHS.map((w, i) => (
          <button key={w} className={`scrib-size${width === i ? ' on' : ''}`} aria-label={['Thin', 'Medium', 'Thick'][i]} onClick={() => setWidth(i)}>
            <span style={{ width: w + 2, height: w + 2, background: color === ERASER ? '#bbb' : COLORS[color] }} />
          </button>
        ))}
        <button className="scrib-tool" disabled={!strokes.length} onClick={() => { setStrokes((s) => s.slice(0, -1)); setFull(false) }}>↩️ Undo</button>
        <button className="scrib-tool" disabled={!strokes.length} onClick={() => { setStrokes([]); setFull(false) }}>🗑️ Clear</button>
      </div>
    </div>
  )
}

// ── 🎬 The show ─────────────────────────────────────────────
function ShowPhase({ d, me, hue, online, iRun, onNext, onReact, onMic, onNoise }) {
  const { book, upto } = d.show
  const owner = d.chain[book]
  const pages = pagesOf(d, book)
  const lastPage = upto === d.steps - 1
  const perfect = lastPage && !pages[upto]?.skipped && sameWords(pages[0]?.text, pages[upto]?.text)
  const end = useRef(null)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) { first.current = false; return }
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    playSfx(upto === 0 ? 'turn' : lastPage ? (perfect ? 'fanfare' : 'ding') : 'pop')
  }, [book, upto]) // eslint-disable-line react-hooks/exhaustive-deps -- once per new page

  const iDrive = owner === me || (iRun && !online.has(owner))
  const lastBook = book === d.chain.length - 1
  const label = !lastPage ? '▶ Next page' : lastBook ? '🏆 Add up the scores' : `▶ Next chain (${d.chain[book + 1]}'s)`
  return (
    <div className="talk-phase">
      {perfect && <Confetti count={50} />}
      <h2 className="talk-title small">📖 {owner === me ? 'Your' : `${owner}'s`} chain <span className="scrib-of">({book + 1} of {d.chain.length})</span></h2>
      <p className="talk-sub small">{owner === me ? 'Read it out loud as each page appears!' : `${owner} reads it out. Tap 😂 🤩 ❤️ on every page you like!`}</p>
      <LaughMeter d={d} me={me} online={online} page={`${book}:${upto}`} onMic={onMic} onNoise={(level) => onNoise(book, upto, level)} />
      <div className="scrib-pages">
        {pages.slice(0, upto + 1).map((p, i) => p && (
          <Page key={i} page={p} step={i} me={me} hue={hue} reacts={reactsFor(d, book, i)} noise={d[`noise:${book}:${i}`]} onReact={(id) => { onReact(book, i, id); playSfx('pop') }} />
        ))}
      </div>
      {lastPage && (
        <div className={`scrib-verdict${perfect ? ' perfect' : ''}`}>
          {perfect ? '⭐ PERFECT CHAIN! It came back the same — +3 for everyone on it!' : `From “${pages[0]?.text}” to “${pages[upto]?.text}” 😂`}
        </div>
      )}
      <div ref={end} />
      {iDrive ? (
        <button className="big-btn create-btn talk-wide" onClick={() => onNext(book, upto)}>{label}</button>
      ) : (
        <>
          <p className="talk-sub">Waiting for {owner} to turn the page…</p>
          {iRun && <button className="talk-link" onClick={() => onNext(book, upto)}>Turn it for them ▶</button>}
        </>
      )}
    </div>
  )
}

// 🔊 How loud is the room? One phone listens, everybody sees the needle.
function LaughMeter({ d, me, online, page, onMic, onNoise }) {
  const mic = useLaughMic({ page, onBest: onNoise, onStart: () => onMic(true), onStop: () => onMic(false) })
  const heard = useNoise()
  const mine = d.mic === me && mic.state === 'on'
  const working = mine || (d.mic && d.mic !== me && online.has(d.mic))
  if (!working) {
    return (
      <div className="laugh-off">
        <button className="laugh-start" disabled={mic.state === 'asking'} onClick={mic.start}>🎤 Turn on the laugh-o-meter</button>
        <p className="talk-sub small">{mic.state === 'blocked'
          ? "This phone won't let us use the microphone. Check Safari's settings, or try someone else's phone."
          : 'One phone listens to how loud the room laughs: +5 for the loudest page of each chain. It never records anything.'}</p>
      </div>
    )
  }
  const level = mine ? mic.level : heard
  return (
    <div className="laugh-meter" aria-label="Laugh-o-meter">
      <span>🔊</span>
      <div className="laugh-bar"><i style={{ width: `${level}%` }} /><b style={{ left: `${d[`noise:${page}`] ?? 0}%` }} /></div>
      <small>{mine ? '🎤 this phone' : `🎤 ${d.mic}`}</small>
    </div>
  )
}

function Page({ page, step, me, hue, reacts, noise, onReact }) {
  const kind = kindOf(step)
  const verb = page.skipped ? 'ran out of time ⏰' : page.auto ? 'ran out of time — 🎲 picked' : kind === 'write' ? 'wrote' : kind === 'draw' ? 'drew' : 'guessed'
  const canReact = page.by !== me && !page.skipped && !page.auto
  const count = (id) => Object.values(reacts).filter((x) => x === id).length
  return (
    <div className={`scrib-page ${kind}`} style={{ '--hue': hue(page.by) }}>
      <div className="scrib-page-who"><Avatar name={page.by} hue={hue} size="sm" /> {page.by === me ? 'You' : page.by} {verb}</div>
      {kind === 'draw'
        ? (page.ink ? <Ink ink={page.ink} /> : <div className="scrib-blank">😶 (nothing)</div>)
        : <div className="scrib-page-text">“{page.text}”</div>}
      <div className="scrib-reacts">
        {(canReact || Object.keys(reacts).length > 0) && REACTIONS.map(({ id, emoji }) => (
          <button key={id} className={`scrib-react${reacts[me] === id ? ' on' : ''}`} disabled={!canReact} onClick={() => onReact(id)} aria-label={`React ${emoji}`} aria-pressed={reacts[me] === id}>
            {emoji}{count(id) > 0 && <b>{count(id)}</b>}
          </button>
        ))}
        {noise > 0 && <span className="scrib-noise">🔊 {noise}</span>}
      </div>
    </div>
  )
}

// ── 🏆 After the show ───────────────────────────────────────
function RoundScores({ d, me, hue, online, iRun, onNext }) {
  const pts = d.roundPts ?? {}
  const tally = d.tally ?? {}
  const rows = Object.keys(pts).sort((a, b) => pts[b] - pts[a])
  const last = d.round >= d.total
  const hostName = online.has(d.host) ? d.host : d.order.find((p) => online.has(p))
  return (
    <div className="talk-phase">
      <h2 className="talk-title">{d.perfect?.length ? `⭐ ${d.perfect.length} perfect chain${d.perfect.length > 1 ? 's' : ''}!` : '🏆 The favourites'}</h2>
      {d.loudest && <p className="talk-sub">🔊 Loudest laugh of the round: <b>{d.loudest.by === me ? 'YOU' : d.loudest.by}</b> with {d.loudest.level}/100!</p>}
      <div className="vote-results">
        {rows.map((p) => (
          <div key={p} className="vote-result" style={{ '--hue': hue(p) }}>
            <Avatar name={p} hue={hue} size="sm" />
            <span className="vr-name">{p === me ? 'You' : p}</span>
            <span className="vr-voted">{[['😂', 'reacts'], ['🔊', 'laughs'], ['⭐', 'perfect']].map(([e, k]) => (tally[p]?.[k] ? `${e} ${tally[p][k]}` : '')).filter(Boolean).join('  ')}</span>
            <span className={`vr-pts${pts[p] ? ' plus' : ''}`}>{pts[p] ? `+${pts[p]}` : '0'}</span>
          </div>
        ))}
      </div>
      <ScoreChips scores={d.scores} me={me} hue={hue} />
      {iRun ? (
        <button className="big-btn create-btn talk-wide" onClick={onNext}>{last ? '🏆 Final scores' : `▶ Round ${d.round + 1}`}</button>
      ) : (
        <p className="talk-sub">Waiting for {hostName ?? 'the host'}…</p>
      )}
    </div>
  )
}
