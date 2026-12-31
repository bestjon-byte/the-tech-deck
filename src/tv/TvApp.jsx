import { Fragment, useState, useEffect, useMemo } from 'react'
import { RoomProvider, useStorage, useOthers, useStatus, useUpdateMyPresence } from '../liveblocks.config'
import { NO_STORAGE } from '../lib/roomStorage'
import { useNoticeboard, useHouses, useRecent } from '../lib/noticeboard'
import { useHouse, saveHouse } from '../lib/house'
import { gameNow } from '../lib/gameClock'
import { useClockPause } from '../engine/pause'
import { useKeepAwake } from '../lib/keepAwake'
import { hueOf } from '../lib/looks'
import { useCalm } from '../lib/motion'
import { isMuted, setMuted, playSfx, playVoice, startTvSound, useSoundReady } from '../lib/sfx'
import ErrorBoundary from '../components/ErrorBoundary'
import HouseSync from '../components/HouseSync'
import RoomTrouble from '../components/RoomTrouble'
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
// Nobody wants to type with a TV remote, so the telly follows the people:
//   • on the first screen, it jumps into the next game made in this house
//   • someone here makes a new room → it counts down and goes there by itself
//     ("Stay here" stops it)
//   • they tap "📺 Bring the TV here" on their phone → it goes straight away
//   • everyone's left, and there's a newer game → it follows them
// "This house" is picked once from the list of houses (made on a phone), or it's the
// house of the last room it showed (lib/house.js). Games in other houses never move it.

const FOLLOW_MS = 8000 // room empty for this long → go to the newest game
const MOVE_SECS = 8 // countdown before moving to somebody's new room

// Notes are told apart by what's on them, never by the clock (tellies' clocks are often wrong).
const noteId = (n) => (n ? `${n.code}@${n.at}` : '')

const roomInUrl = () => {
  const code = (new URLSearchParams(location.search).get('tv') ?? '').toUpperCase()
  return /^[A-Z0-9]{4}$/.test(code) ? code : ''
}

export default function TvApp() {
  const [room, setRoom] = useState(roomInUrl)
  const house = useHouse()
  const board = useNoticeboard(house)
  const latest = useRecent(board?.latest)
  const [handled, setHandled] = useState(null) // the notes we've already dealt with
  const [chosen, setChosen] = useState(false) // somebody's told us which room to show
  useKeepAwake()
  useEffect(startTvSound, [])

  useEffect(() => {
    document.documentElement.classList.add('tv-mode') // everything's sized from the screen height
    return () => document.documentElement.classList.remove('tv-mode')
  }, [])
  // Remember the room in the address, so a refresh (or a power cut) comes straight back.
  useEffect(() => { history.replaceState(null, '', `/?tv=${room}`) }, [room])

  const allHandled = () => { if (board) setHandled({ house: house.id, latest: noteId(board.latest), tv: noteId(board.tv) }) }
  const go = (code) => { allHandled(); setChosen(true); setRoom(code) }

  // Whatever was on the board when we switched on (or changed house) is old news.
  const ready = !!board && handled?.house === house.id
  if (board && !ready) allHandled()
  // Something new's been pinned: a phone calling us over beats a newly made room.
  let call = null
  if (ready) {
    if (noteId(board.tv) !== handled.tv) call = { ...board.tv, asked: true }
    else if (noteId(board.latest) !== handled.latest) call = board.latest
  }
  if (call && call.code === room) allHandled()
  else if (call && !room) go(call.code) // just waiting for a game → jump in

  if (!room) return <TvWelcome house={house} latest={latest} onJoin={go} />
  // Somebody picked this room with the remote? Then don't wander off to an older note.
  const next = chosen ? null : latest
  return (
    <ErrorBoundary key={room}>
      <RoomProvider id={`windy-${room}`} initialPresence={{ tv: true }} initialStorage={NO_STORAGE}>
        <HouseSync />
        <RoomTrouble roomCode={room} onLeave={() => go('')} />
        <TvRoom room={room} latest={next} call={call && call.code !== room ? call : null} onRoom={go} onStay={allHandled} />
      </RoomProvider>
    </ErrorBoundary>
  )
}

// "Joshua made a new room": move there, unless someone says not to.
function MoveOver({ call, onGo, onStay }) {
  const [left, setLeft] = useState(MOVE_SECS)
  useEffect(() => {
    if (call.asked) return onGo()
    const t = setTimeout(() => (left > 1 ? setLeft(left - 1) : onGo()), 1000)
    return () => clearTimeout(t)
  }, [call.asked, left]) // eslint-disable-line react-hooks/exhaustive-deps -- a countdown, not a listener
  if (call.asked) return null
  return (
    <div className="tv-move" role="alertdialog" aria-label="New room">
      <div>
        <b>🆕 {call.by} made a new room: {call.code}</b>
        <span>Going there in {left}…</span>
      </div>
      <button className="tv-btn go" autoFocus onClick={onGo}>Go now</button>
      <button className="tv-btn" onClick={onStay}>Stay here</button>
    </div>
  )
}

function TvWelcome({ house, latest, onJoin }) {
  const [code, setCode] = useState('')
  return (
    <div className="tv tv-welcome">
      <div className="tv-huge">📺</div>
      <h1>The Tech Deck TV</h1>
      <p className="tv-dim">{house ? `🏠 ${house.name}'s house. Make a game on your phone and it'll pop up here by itself` : 'Which house is this TV in?'}</p>
      {!house && <TvHouses onJoin={onJoin} />}
      <form className="tv-join" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) onJoin(code) }}>
        {house && latest && (
          <button type="button" className="tv-btn go" autoFocus onClick={() => onJoin(latest.code)}>
            Show {latest.code} <small>made by {latest.by} · {latest.ago}</small>
          </button>
        )}
        <input className="tv-code-input" maxLength={4} placeholder="or type a code" aria-label="Room code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <button className="tv-btn" disabled={code.length !== 4}>Go</button>
      </form>
      {house && <button className="tv-mini" onClick={() => saveHouse(null)}>Not {house.name}'s house?</button>}
    </div>
  )
}

// Picked once with the remote. If they're already playing, go straight there.
function TvHouses({ onJoin }) {
  const houses = useHouses()
  if (!houses?.length) return <p className="tv-dim">{houses ? "Make a house on your phone and it'll show up here" : 'Looking for houses…'}</p>
  return (
    <div className="tv-join tv-houses">
      {houses.map((h, i) => (
        <button key={h.id} type="button" className="tv-btn go" autoFocus={i === 0} onClick={() => { saveHouse(h); if (h.game) onJoin(h.game.code) }}>
          🏠 {h.name}'s house {h.game && <small>{h.game.code} · made by {h.game.by} · {h.game.ago}</small>}
        </button>
      ))}
    </div>
  )
}

function TvRoom({ room, latest, call, onRoom, onStay }) {
  const root = useStorage((r) => r)
  const status = useStatus()
  const others = useOthers()
  useReceiveInk() // 🖍️ Scribble Whispers: lines arrive as they're drawn
  const people = others.map((o) => o.presence.playerId).filter(Boolean)
  const view = useMemo(() => (root ? publicView(root) : null), [root])
  const [sound, setSound] = useState(() => !isMuted())
  // 🔊 Tell the phones when our sound's really working, so they leave the voice to us.
  const ready = useSoundReady()
  const updateMyPresence = useUpdateMyPresence()
  useEffect(() => { updateMyPresence({ sound: sound && ready }) }, [sound, ready, updateMyPresence])
  const paused = view?.paused ?? null
  useClockPause(!!paused)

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
        {sound && !ready && <button className="tv-mini tv-unlock" autoFocus>🔇 Press OK for sound</button>}
        <button className="tv-mini" onClick={() => { setMuted(sound); setSound(!sound) }} aria-label={sound ? 'Turn TV sound off' : 'Turn TV sound on'}>{sound ? '🔊' : '🔇'}</button>
        <button className="tv-mini" onClick={() => onRoom('')} aria-label="Change room">🔀 {room}</button>
      </header>
      {view ? <TvGame view={view} online={online} /> : <TvLobby room={room} people={people} bots={Object.keys(root?.bots ?? {})} />}
      {view && <FXLayer key={room} myId="📺" />}
      {paused && (
        <div className="tv-pause">
          <div className="tv-huge">⏸️</div>
          <h1 className="tv-bigger">Paused</h1>
          <p className="tv-note">{paused} needs a minute</p>
        </div>
      )}
      {call && <MoveOver key={noteId(call)} call={call} onGo={() => onRoom(call.code)} onStay={onStay} />}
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
  if (view.over) return <TvOver over={view.over} live={moved} hue={hue} />
  return <TvTable key={key} view={view} live={moved} hue={hue} online={online} />
}

function TvTable({ view, live, hue, online }) {
  const calm = useCalm()
  const revealed = useAfter(live && !calm ? view.hold : 0)
  const Box = view.stage.kind === 'notes' ? Fragment : FitBox
  // A new round/phase: its sound, and Joshage reading the question out.
  useEffect(() => {
    if (!live) return
    if (view.sfx) playSfx(view.sfx)
    if (!view.say) return
    const t = setTimeout(() => playVoice(view.say), 400)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once per phase
  const seats = revealed ? view.seats : (view.before ?? view.seats)
  return (
    <>
      <main className="tv-stage">
        {live && view.clock > 0 && <Clock secs={view.clock} />}
        {/* Dodgy Note fills the screen by itself; everything else is shrunk until it fits. */}
        <Box><TvStage stage={view.stage} live={live && !calm} revealed={revealed} hue={hue} /></Box>
      </main>
      {!view.stage.full && <Seats seats={seats} turn={view.turn} hue={hue} online={online} />}
    </>
  )
}

function Clock({ secs }) {
  const [left, setLeft] = useState(secs)
  useEffect(() => {
    const t0 = gameNow()
    const id = setInterval(() => setLeft(Math.max(0, secs - Math.floor((gameNow() - t0) / 1000))), 250)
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

function TvOver({ over, live, hue }) {
  useEffect(() => { if (live) playSfx('winner') }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once per game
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
