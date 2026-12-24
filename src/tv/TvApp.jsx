import { useState, useEffect, useMemo } from 'react'
import { RoomProvider, useStorage, useOthers, useStatus } from '../liveblocks.config'
import { newRoomStorage } from '../lib/roomStorage'
import { useLatestRoom } from '../lib/noticeboard'
import { useKeepAwake } from '../lib/keepAwake'
import { hueOf } from '../lib/looks'
import { useCalm } from '../lib/motion'
import { isMuted, setMuted } from '../lib/sfx'
import ErrorBoundary from '../components/ErrorBoundary'
import FXLayer, { Confetti } from '../components/FXLayer'
import CardFace from '../components/CardFace'
import CardBack from '../components/CardBack'
import { publicView } from './publicView'
import TvStage, { FitBox } from './TvStage'
import { useAfter } from './useAfter'
import { useReceiveInk } from '../lib/liveInk'

// ── 📺 The TV ───────────────────────────────────────────────
// Open /tv on any telly, laptop or tablet everyone can see. It joins the room
// as a TV (presence { tv: true }, no name), so it's never a player, never makes
// a move and never writes anything. It draws only what publicView() gives it.
//
// Nobody wants to type with a TV remote: leave it on the first screen and it
// jumps into the next game anyone creates. If everyone leaves a room and a
// newer one appears, it follows them there too.

const FOLLOW_MS = 8000 // room empty for this long → go to the newest game

const roomInUrl = () => {
  const code = (new URLSearchParams(location.search).get('tv') ?? '').toUpperCase()
  return /^[A-Z0-9]{4}$/.test(code) ? code : ''
}

export default function TvApp() {
  const [room, setRoom] = useState(roomInUrl)
  const latest = useLatestRoom()
  const [openedAt] = useState(() => Date.now())
  useKeepAwake()

  useEffect(() => {
    document.documentElement.classList.add('tv-mode') // everything's sized from the screen height
    return () => document.documentElement.classList.remove('tv-mode')
  }, [])
  // Remember the room in the address, so a refresh (or a power cut) comes straight back.
  useEffect(() => { history.replaceState(null, '', `/?tv=${room}`) }, [room])

  // A game was made while the TV was waiting → jump in.
  if (!room && latest && latest.at > openedAt) setRoom(latest.code)

  if (!room) return <TvWelcome latest={latest} onJoin={setRoom} />
  return (
    <ErrorBoundary key={room}>
      <RoomProvider id={`windy-${room}`} initialPresence={{ tv: true }} initialStorage={newRoomStorage}>
        <TvRoom room={room} latest={latest} onRoom={setRoom} />
      </RoomProvider>
    </ErrorBoundary>
  )
}

function TvWelcome({ latest, onJoin }) {
  const [code, setCode] = useState('')
  return (
    <div className="tv tv-welcome">
      <div className="tv-huge">📺</div>
      <h1>The Tech Deck TV</h1>
      <p className="tv-dim">Make a game on your phone and it'll pop up here by itself</p>
      <form className="tv-join" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) onJoin(code) }}>
        {latest && (
          <button type="button" className="tv-btn go" autoFocus onClick={() => onJoin(latest.code)}>
            Show {latest.code} <small>made by {latest.by} · {latest.ago}</small>
          </button>
        )}
        <input className="tv-code-input" maxLength={4} placeholder="or type a code" aria-label="Room code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <button className="tv-btn" disabled={code.length !== 4}>Go</button>
      </form>
    </div>
  )
}

function TvRoom({ room, latest, onRoom }) {
  const root = useStorage((r) => r)
  const status = useStatus()
  const others = useOthers()
  useReceiveInk() // 🖍️ Scribble Whispers: lines arrive as they're drawn
  const people = others.map((o) => o.presence.playerId).filter(Boolean)
  const view = useMemo(() => (root ? publicView(root) : null), [root])
  const [sound, setSound] = useState(() => !isMuted())

  // Everybody's gone, and there's a newer game → follow them.
  const next = people.length === 0 && latest && latest.code !== room ? latest.code : null
  useEffect(() => {
    if (!next || status !== 'connected') return
    const t = setTimeout(() => onRoom(next), FOLLOW_MS)
    return () => clearTimeout(t)
  }, [next, status, onRoom])

  const online = new Set([...people, ...Object.keys(root?.bots ?? {})])
  return (
    <div className={`tv${view?.talk ? ' talk' : ''}${view ? ` tv-${view.gameId}` : ''}`}>
      <header className="tv-head">
        <span className="tv-game">{view ? `${view.emoji} ${view.name}` : '🃏 The Tech Deck'}</span>
        <span className="tv-round">{view?.round}</span>
        {status !== 'connected' && <span className="tv-round">📡 reconnecting…</span>}
        <button className="tv-mini" onClick={() => { setMuted(sound); setSound(!sound) }} aria-label={sound ? 'Turn TV sound off' : 'Turn TV sound on'}>{sound ? '🔊' : '🔇'}</button>
        <button className="tv-mini" onClick={() => onRoom('')} aria-label="Change room">{room}</button>
      </header>
      {view ? <TvGame view={view} online={online} /> : <TvLobby room={room} people={people} bots={Object.keys(root?.bots ?? {})} />}
      {view && <FXLayer key={room} myId="📺" />}
    </div>
  )
}

function TvLobby({ room, people, bots }) {
  return (
    <main className="tv-lobby">
      <p className="tv-dim">Join on your phone at <b>{location.host}</b> with the code</p>
      <div className="tv-code">{room}</div>
      <div className="tv-people">
        {people.map((p, i) => <span key={p} className="tv-person" style={{ '--hue': hueOf(p, i) }}>{p}</span>)}
        {bots.map((p) => <span key={p} className="tv-person bot">🤖 {p}</span>)}
        {people.length === 0 && <span className="tv-dim">Waiting for players…</span>}
      </div>
    </main>
  )
}

function TvGame({ view, online }) {
  // Did this round/phase start while we were watching? (If the TV's just been
  // switched on, reveals jump to the end and clocks aren't shown.)
  const key = `${view.gameId}|${view.key}`
  const [firstKey] = useState(key)
  const [moved, setMoved] = useState(false)
  if (!moved && key !== firstKey) setMoved(true)
  const hues = Object.fromEntries(view.seats.map((s, i) => [s.name, hueOf(s.name, i)]))
  const hue = (name) => hues[name] ?? hueOf(name)
  if (view.over) return <TvOver over={view.over} hue={hue} />
  return <TvTable key={key} view={view} live={moved} hue={hue} online={online} />
}

function TvTable({ view, live, hue, online }) {
  const calm = useCalm()
  const revealed = useAfter(live && !calm ? view.hold : 0)
  const seats = revealed ? view.seats : (view.before ?? view.seats)
  return (
    <>
      <main className="tv-stage">
        {live && view.clock > 0 && <Clock secs={view.clock} />}
        <FitBox><TvStage stage={view.stage} live={live && !calm} revealed={revealed} hue={hue} /></FitBox>
      </main>
      <Seats seats={seats} turn={view.turn} hue={hue} online={online} />
    </>
  )
}

function Clock({ secs }) {
  const [left, setLeft] = useState(secs)
  useEffect(() => {
    const t0 = Date.now()
    const id = setInterval(() => setLeft(Math.max(0, secs - Math.floor((Date.now() - t0) / 1000))), 250)
    return () => clearInterval(id)
  }, [secs])
  return <div className={`tv-clock${left <= 10 ? ' low' : ''}`}>{left}</div>
}

function Seats({ seats, turn, hue, online }) {
  return (
    <footer className="tv-seats" style={{ '--n': Math.max(seats.length, 4) }}>
      {seats.map((s) => (
        <div key={s.name} data-seat={s.name} className={`tv-seat${turn === s.name ? ' turn' : ''}${s.out ? ' out' : ''}`} style={{ '--hue': hue(s.name) }}>
          <div className="tv-seat-name">{s.crown && '👑 '}{!online.has(s.name) && '📵 '}{s.name}</div>
          {s.sub && <div className="tv-seat-sub">{s.sub}</div>}
          {(s.up?.length > 0 || s.down > 0 || s.backs > 0) && (
            <div className="tv-seat-cards">
              {s.backs > 0 && <span className="tv-fan">{Array.from({ length: Math.min(s.backs, 7) }, (_, i) => <CardBack key={i} />)}</span>}
              {s.down > 0 && s.down > (s.up?.length ?? 0) && Array.from({ length: s.down - (s.up?.length ?? 0) }, (_, i) => <CardBack key={`d${i}`} />)}
              {s.up?.map((c) => <CardFace key={c.id} label={c.label} red={c.red} />)}
            </div>
          )}
          {s.tags?.length > 0 && <div className="tv-tags">{s.tags.map((t) => <span key={t}>{t}</span>)}</div>}
        </div>
      ))}
    </footer>
  )
}

function TvOver({ over, hue }) {
  return (
    <main className="tv-stage">
      <Confetti count={80} loop />
      <FitBox>
        <div className="tv-col">
          <div className="tv-huge">{over.emoji}</div>
          <h1>{over.title}</h1>
          <div className="tv-rows">
            {over.rows.map((r, i) => (
              <div key={r.name} className="tv-row" style={{ '--hue': hue(r.name), '--i': i }}>
                <span>{r.medal ?? ['🥇', '🥈', '🥉'][i] ?? '·'}</span><b>{r.name}</b><span>{r.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </FitBox>
    </main>
  )
}
