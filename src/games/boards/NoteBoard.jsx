import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { useStorage, useMutation, useOthers } from '../../liveblocks.config'
import TopBar from '../../components/TopBar'
import WinnerScreen from '../../components/WinnerScreen'
import { Confetti } from '../../components/FXLayer'
import { Avatar, WaitingFor, ScoreChips } from '../../components/TalkBits'
import { useInCharge } from '../../engine/inCharge'
import { hueOf, rand } from '../../lib/looks'
import { playSfx } from '../../lib/sfx'
import { deckOf } from '../words/noteWords'
import {
  MAX_WORDS, KIND_OF_SLOT, isJuicy, snapsOn, face, noteText, keysOf, standings, votersOf, readerOf,
  submitNote, takeBackNote, swapTray, startShow, showNext, castVote, countVotes, nextRound,
} from '../rules/dodgyNote'

// ── ✂️ Dodgy Note board ─────────────────────────────────────
// Get a message across in fridge magnets. Rules + storage: rules/dodgyNote.js.
// While you're writing, the board is exactly one screen tall and the magnets
// are made as BIG as will fit (useFit), so every word is on show: no
// scrolling, no tabs. The host's phone (or the next online one) does the
// automatic moves. Clocks are counted on each phone (no clock sync).

const GRACE = 5 // seconds after the clock hits 0 before the host's phone moves on anyway

function useElapsed() {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const t0 = Date.now()
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 250)
    return () => clearInterval(id)
  }, [])
  return elapsed
}

function useOnce(when, fire) {
  const done = useRef(false)
  useEffect(() => {
    if (!when || done.current) return
    done.current = true
    fire()
  }, [when]) // eslint-disable-line react-hooks/exhaustive-deps -- once, with things as they are now
}

export default function NoteBoard({ playerName: me, roomCode, onLeave }) {
  const s = useStorage((root) => root.note)
  const seats = useStorage((root) => root.playerOrder) ?? []
  const others = useOthers()
  const online = new Set([me, ...others.map((o) => o.presence.playerId)])
  const iRun = useInCharge(me, s?.host, seats)
  const hue = (name) => hueOf(name, seats.indexOf(name))
  const phase = s?.phase
  const round = s?.round ?? 0

  const doSubmit = useMutation(({ storage }, ids) => submitNote(storage, me, ids, round), [me, round])
  const doTakeBack = useMutation(({ storage }) => takeBackNote(storage, me, round), [me, round])
  const doSwap = useMutation(({ storage }) => swapTray(storage, me, round), [me, round])
  const doShow = useMutation(({ storage }) => startShow(storage, round), [round])
  const doNextNote = useMutation(({ storage }, from) => showNext(storage, round, from), [round])
  const doVote = useMutation(({ storage }, author) => castVote(storage, me, author, round), [me, round])
  const doCount = useMutation(({ storage }) => countVotes(storage, round), [round])
  const doNext = useMutation(({ storage }) => nextRound(storage, round), [round])

  if (!phase) {
    return (
      <div className="game-board talk-board dn-board">
        <TopBar roomCode={roomCode} onLeave={onLeave} />
        <p className="talk-sub" style={{ marginTop: 40 }}>Cutting up the newspaper…</p>
      </div>
    )
  }

  if (phase === 'over') {
    const order = standings(s)
    const best = s.scores[order[0]] ?? 0
    const winners = order.filter((p) => s.scores[p] === best)
    return (
      <WinnerScreen
        className="talk"
        emoji="✂️"
        title={winners.length > 1 ? `${winners.join(' & ')} win!` : winners[0] === me ? 'You win! 🎉' : `${winners[0]} wins!`}
        scores={order.map((p) => ({
          name: p,
          medal: s.scores[p] === best ? '🥇' : undefined,
          detail: `${s.scores[p]} vote${s.scores[p] === 1 ? '' : 's'}`,
        }))}
        onLeave={onLeave}
      />
    )
  }

  const prompt = deckOf(s.settings.deck).prompts[s.prompt]
  const playing = s.order.includes(me)
  const common = { s, me, hue, online, iRun, prompt }

  if (phase === 'write' && playing) {
    return (
      <div className="game-board talk-board dn-board dn-writing">
        <TopBar roomCode={roomCode} onLeave={onLeave} />
        <WritePhase key={s.roundId} {...common} onSubmit={doSubmit} onTakeBack={doTakeBack} onSwap={doSwap} onShow={doShow} />
      </div>
    )
  }

  const hostName = online.has(s.host) ? s.host : seats.find((p) => online.has(p))
  return (
    <div className="game-board talk-board dn-board">
      <TopBar roomCode={roomCode} onLeave={onLeave} />
      <div className="talk-strip">
        <span className="talk-round">Round {round} of {s.total}</span>
        <span className="talk-cat">{phase === 'show' ? `Note ${s.upto + 1} of ${s.reel.length}` : phase === 'vote' ? '🗳️ Vote' : phase === 'result' ? '🏆 Results' : '👀 Watching'}</span>
      </div>
      <div className="talk-main">
        {phase === 'write' && (
          <div className="talk-phase">
            <h2 className="talk-title small">👀 You're watching</h2>
            <p className="talk-sub">You joined after this game started. You're in from the next one!</p>
            <div className="dn-prompt big">{prompt}</div>
          </div>
        )}
        {phase === 'show' && <ShowPhase key={`${s.roundId}:${s.upto}`} {...common} onNext={() => doNextNote(s.upto)} />}
        {phase === 'vote' && <VotePhase key={s.roundId} {...common} onVote={doVote} onCount={doCount} />}
        {phase === 'result' && <ResultPhase key={s.roundId} {...common} hostName={hostName} onNext={doNext} />}
      </div>
    </div>
  )
}

// ── Bits ────────────────────────────────────────────────────

// Make the magnets as big as they can be while still ALL fitting in the box.
// `most` = the biggest they may get, given the box's height.
function useFit(ref, deps, most) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      let lo = 18, hi = Math.max(18, Math.floor(most(el.clientHeight))) // magnet height in px
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        el.style.setProperty('--mag', `${mid}px`)
        if (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth) lo = mid
        else hi = mid - 1
      }
      el.style.setProperty('--mag', `${lo}px`)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps -- refit when the magnets change
}

// A finished note, in letters cut out of newspapers. Same look on every phone.
export function CutOutNote({ words, seed = 0, big }) {
  return (
    <div className={`dn-paper${big ? ' big' : ''}`} role="img" aria-label={noteText(words)}>
      {words.map((w, i) => {
        const r = (k) => rand(seed * 97 + i * 13 + k)
        return (
          <span
            key={i}
            className={`dn-cut c${Math.floor(r(1) * 8)}${snapsOn(w) ? ' snap' : ''}`}
            style={{ '--tilt': `${(r(2) * 9 - 4.5).toFixed(1)}deg`, '--drop': `${(r(3) * 6 - 3).toFixed(1)}px`, '--i': i }}
          >
            {face(w)}
          </span>
        )
      })}
    </div>
  )
}
// A look for each note that doesn't depend on who wrote it being shown first.
const seedOf = (s, author) => s.round * 7 + s.reel.indexOf(author)

// ── ✍️ Write: the fridge ────────────────────────────────────
function WritePhase({ s, me, hue, online, iRun, prompt, onSubmit, onTakeBack, onSwap, onShow }) {
  const tray = s[`tray:${me}`]
  const mine = s[`note:${me}`]
  const notes = keysOf(s, 'note:')
  const waiting = s.order.filter((p) => !notes[p])
  const allIn = waiting.length === 0
  const draftKey = `tech-deck-note:${s.roundId}` // survives the phone reloading the page
  const [ids, setIds] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(draftKey)) ?? [] } catch { return [] }
  })
  const [askSwap, setAskSwap] = useState(false)
  const [dragId, setDragId] = useState(null)
  const [at, setAt] = useState(null) // where the finger is while dragging
  const press = useRef(null)
  const strip = useRef(null)
  const fridge = useRef(null)
  const elapsed = useElapsed()
  const secs = s.settings.timer || null
  const left = secs == null ? null : secs - elapsed

  useEffect(() => { playSfx('turn') }, [])
  useEffect(() => {
    try { sessionStorage.setItem(draftKey, JSON.stringify(ids)) } catch { /* private mode: no saved draft */ }
  }, [draftKey, ids])
  useFit(fridge, [tray, !!mine], () => 72)
  useFit(strip, [ids, tray, !!mine], (h) => (h - 19) / 2) // two rows, smaller if the note's a long one

  // My clock ran out → hand in whatever's there. Way past it → the host's phone moves on.
  useOnce(left != null && left <= 0 && !mine, () => onSubmit(ids))
  useOnce(iRun && left != null && left <= -GRACE, onShow)
  useEffect(() => {
    if (!iRun || !allIn) return
    const t = setTimeout(onShow, 1200)
    return () => clearTimeout(t)
  }, [iRun, allIn, onShow])

  function toggle(id) {
    if (ids.includes(id)) setIds(ids.filter((x) => x !== id))
    else if (ids.length < MAX_WORDS) setIds([...ids, id])
    else { playSfx('buzz'); return }
    playSfx('pop')
  }

  // Your note: tap a magnet to take it off, or drag it to a new place.
  function down(e) {
    const el = e.target.closest('[data-id]')
    if (!el) return
    strip.current.setPointerCapture(e.pointerId)
    press.current = { id: Number(el.dataset.id), x: e.clientX, y: e.clientY, moved: false }
  }
  function move(e) {
    const p = press.current
    if (!p) return
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return
    p.moved = true
    setDragId(p.id)
    setAt({ x: e.clientX, y: e.clientY })
    const over = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.dataset?.id != null && strip.current.contains(n))
    const overId = over ? Number(over.dataset.id) : null
    if (overId == null || overId === p.id) return
    const box = over.getBoundingClientRect()
    const after = e.clientX > box.left + box.width / 2
    setIds((list) => {
      const rest = list.filter((x) => x !== p.id)
      rest.splice(rest.indexOf(overId) + (after ? 1 : 0), 0, p.id)
      return rest
    })
  }
  function up(e) {
    const p = press.current
    press.current = null
    setDragId(null)
    setAt(null)
    if (p && !p.moved && e.type === 'pointerup') toggle(p.id)
  }

  if (mine) {
    return (
      <div className="talk-main">
        <div className="talk-phase">
          <div className="dn-prompt big">{prompt}</div>
          {mine.words.length
            ? <CutOutNote words={mine.words} seed={s.round} />
            : <p className="talk-sub">You didn't stick anything up this time.</p>}
          {(left == null || left > 0) && !allIn && <button className="talk-link" onClick={onTakeBack}>✏️ Wait, change it</button>}
          <WaitingFor players={s.order} done={notes} hue={hue} online={online} verb="done" allDone="All the notes are in… ✂️" />
          {left != null && left > 0 && !allIn && <div className={`scrib-clock${left <= 10 ? ' low' : ''}`}>⏱️ {left}s</div>}
          {iRun && waiting.length > 0 && (waiting.every((p) => !online.has(p)) || (secs == null && elapsed >= 60)) && (
            <button className="talk-link" onClick={onShow}>⏭ Move on without {waiting.join(' & ')}</button>
          )}
        </div>
      </div>
    )
  }

  const noneLeft = tray.every((w) => w == null)
  const canSwap = !s[`swap:${me}`] && tray.some((w, i) => w != null && isJuicy(i))
  return (
    <>
      <div className="dn-top">
        <div className="dn-prompt">{prompt}</div>
        {left != null && <div className={`dn-clock${left <= 10 ? ' low' : ''}`}>{Math.max(0, left)}</div>}
      </div>
      <div
        className="dn-strip" ref={strip}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
      >
        {ids.length === 0 && <span className="dn-empty">Tap the magnets to write your note</span>}
        {ids.map((id) => (
          <span key={id} data-id={id} className={`dn-mag k-${KIND_OF_SLOT[id]}${snapsOn(tray[id]) ? ' snap' : ''}${dragId === id ? ' lifted' : ''}`}>
            {face(tray[id])}
          </span>
        ))}
      </div>
      <div className="dn-fridge" ref={fridge}>
        {tray.map((w, i) => w != null && (
          <button key={i} className={`dn-mag k-${KIND_OF_SLOT[i]}${ids.includes(i) ? ' used' : ''}`} aria-pressed={ids.includes(i)} onClick={() => toggle(i)}>
            {w}
          </button>
        ))}
        {noneLeft && <p className="talk-sub">Your fridge is empty! 🫥</p>}
      </div>
      <div className="dn-bar">
        {askSwap ? (
          <>
            <button className="dn-btn" onClick={() => setAskSwap(false)}>Keep them</button>
            <button className="dn-btn go" onClick={() => { setAskSwap(false); setIds([]); onSwap(); playSfx('whoosh') }}>🔄 Swap them all (once a game)</button>
          </>
        ) : (
          <>
            {canSwap && <button className="dn-btn" onClick={() => setAskSwap(true)} aria-label="Swap my juicy words">🔄 Swap</button>}
            {ids.length > 0 && <button className="dn-btn" onClick={() => setIds([])}>Clear</button>}
            <button className="dn-btn go" disabled={ids.length === 0 && !noneLeft} onClick={() => { onSubmit(ids); playSfx('slam') }}>
              {noneLeft ? 'Pass' : `📌 Stick it up${ids.length ? ` · ${ids.length}/${MAX_WORDS}` : ''}`}
            </button>
          </>
        )}
      </div>
      {dragId != null && at && <span className={`dn-mag dn-ghost k-${KIND_OF_SLOT[dragId]}`} style={{ left: at.x, top: at.y }}>{face(tray[dragId])}</span>}
    </>
  )
}

// ── 🎬 The show: one note at a time, no names ───────────────
function ShowPhase({ s, me, hue, online, iRun, prompt, onNext }) {
  const author = s.reel[s.upto]
  const reader = readerOf(s)
  const last = s.upto + 1 >= s.reel.length
  useEffect(() => { playSfx('slam') }, [])
  return (
    <div className="talk-phase">
      <div className="dn-prompt big">{prompt}</div>
      <CutOutNote words={s[`note:${author}`].words} seed={seedOf(s, author)} big />
      <span className="talk-chip"><Avatar name={reader} hue={hue} size="sm" online={online.has(reader)} />{reader === me ? 'You read' : `${reader} reads`} it OUT LOUD 📢</span>
      {(reader === me || iRun) && (
        <button className="big-btn create-btn talk-wide" onClick={onNext}>{last ? '🗳️ Time to vote' : 'Next note ▶'}</button>
      )}
    </div>
  )
}

// ── 🗳️ Vote for the best (not yours) ────────────────────────
function VotePhase({ s, me, hue, online, iRun, prompt, onVote, onCount }) {
  const votes = keysOf(s, 'vote:')
  const voters = votersOf(s)
  const waiting = voters.filter((p) => !votes[p])
  const allIn = waiting.length === 0
  const elapsed = useElapsed()
  useEffect(() => {
    if (!iRun || !allIn) return
    const t = setTimeout(onCount, 1500)
    return () => clearTimeout(t)
  }, [iRun, allIn, onCount])
  const canVote = voters.includes(me)
  return (
    <div className="talk-phase">
      <div className="dn-prompt big">{prompt}</div>
      <p className="talk-sub">{canVote ? 'Tap your favourite. You can change your mind until everyone\'s voted.' : 'The others are voting…'}</p>
      {s.reel.map((author) => (
        <button
          key={author}
          className={`dn-pick${votes[me] === author ? ' on' : ''}`}
          disabled={!canVote || author === me}
          onClick={() => { onVote(author); playSfx('pop') }}
        >
          <CutOutNote words={s[`note:${author}`].words} seed={seedOf(s, author)} />
          {author === me && <span className="dn-tag">Yours. Nice try.</span>}
          {votes[me] === author && <span className="dn-tag on">✓ Your vote</span>}
        </button>
      ))}
      <WaitingFor players={voters} done={votes} hue={hue} online={online} verb="voted" allDone="All the votes are in… 🥁" />
      {iRun && !allIn && (waiting.every((p) => !online.has(p)) || elapsed >= 30) && (
        <button className="talk-link" onClick={onCount}>⏭ Count without {waiting.join(' & ')}</button>
      )}
    </div>
  )
}

// ── 🏆 Who wrote what ───────────────────────────────────────
function ResultPhase({ s, me, hue, iRun, prompt, hostName, onNext }) {
  const gains = s.gains ?? {}
  const votes = keysOf(s, 'vote:')
  const order = [...s.reel].sort((a, b) => (gains[b] ?? 0) - (gains[a] ?? 0))
  const best = gains[order[0]] ?? 0
  const iWon = best > 0 && gains[me] === best
  useEffect(() => { playSfx(iWon ? 'fanfare' : 'ding') }, [iWon])
  return (
    <div className="talk-phase">
      {iWon && <Confetti count={40} />}
      <div className="dn-prompt big">{prompt}</div>
      {order.length === 0 && <p className="talk-sub">Nobody stuck anything up. Pathetic! 😂</p>}
      {order.map((author) => (
        <div key={author} className={`dn-result${best > 0 && gains[author] === best ? ' best' : ''}`}>
          <CutOutNote words={s[`note:${author}`].words} seed={seedOf(s, author)} />
          <div className="dn-by">
            <Avatar name={author} hue={hue} size="sm" />
            <b>{author === me ? 'You' : author}</b>
            <span className="dn-votes">{gains[author] ? `+${gains[author]} from ${Object.keys(votes).filter((v) => votes[v] === author).join(', ')}` : 'no votes'}</span>
          </div>
        </div>
      ))}
      <ScoreChips scores={s.scores} me={me} hue={hue} />
      {iRun
        ? <button className="big-btn create-btn talk-wide" onClick={onNext}>{s.round >= s.total ? '🏆 Final scores' : 'Next round ▶'}</button>
        : <p className="talk-sub">Waiting for {hostName} to go on…</p>}
    </div>
  )
}
