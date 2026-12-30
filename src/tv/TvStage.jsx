import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import CardFace from '../components/CardFace'
import CardBack from '../components/CardBack'
import BurnFX from '../components/BurnFX'
import { Confetti, FXShow } from '../components/FXLayer'
import { Dial } from '../games/boards/DialBoard'
import { Ink } from '../games/boards/ScribbleBoard'
import { CutOutNote } from '../games/boards/NoteBoard'
import { equity, bestHand } from '../games/rules/poker'
import { playSfx, playVoice, preloadVoice } from '../lib/sfx'
import { useNoise } from '../lib/laughMeter'
import { stockClip } from '../games/rules/joshageVoice'
import { useLiveInk } from '../lib/liveInk'
import { DRAMA_JO, FLIP_MS } from './publicView'
import { useAfter } from './useAfter'

// ── 📺 The middle of the TV ─────────────────────────────────
// One little component per `stage.kind` from publicView.js. They only ever get
// the public view, so there's nothing here that could give a secret away.
//   live     — it started while the TV was watching → play the build-up
//   revealed — the phones have finished their build-up

// Shrinks whatever's inside until it all fits — nobody can scroll a telly.
export function FitBox({ children }) {
  const box = useRef(null), inner = useRef(null)
  useLayoutEffect(() => {
    const fit = () => {
      const b = box.current, i = inner.current
      if (!b || !i) return
      i.style.transform = `scale(${Math.min(1, b.clientHeight / i.offsetHeight, b.clientWidth / i.offsetWidth)})`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box.current)
    ro.observe(inner.current)
    return () => ro.disconnect()
  }, [])
  return <div className="tv-fit" ref={box}><div className="tv-fit-in" ref={inner}>{children}</div></div>
}

const Card = ({ c, ...rest }) => <CardFace label={c.label} red={c.red} {...rest} />
const isRed = (suit) => suit === '♥' || suit === '♦'
const Suit = ({ s }) => <b className={`tv-suit${isRed(s) ? ' red' : ''}`}>{s}</b>

function Waiting({ list, hue }) {
  if (!list?.length) return null
  return (
    <div className="tv-waiting">
      {list.map((p) => <span key={p.name} className={`tv-person${p.done ? ' done' : ''}`} style={{ '--hue': hue(p.name) }}>{p.done ? '✓ ' : '… '}{p.name}</span>)}
    </div>
  )
}
function Gains({ list, hue }) {
  if (!list?.length) return null
  return <div className="tv-waiting">{list.map((g) => <span key={g.name} className="tv-person done" style={{ '--hue': hue(g.name) }}>{g.name} +{g.n.toLocaleString('en-GB')}</span>)}</div>
}

const Text = ({ emoji, big, small }) => (
  <div className="tv-col">{emoji && <div className="tv-huge">{emoji}</div>}<h1>{big}</h1>{small && <p className="tv-dim">{small}</p>}</div>
)
const Wait = ({ emoji, big, small, waiting, question, clues, hue }) => (
  <div className="tv-col">
    {emoji && <div className="tv-huge">{emoji}</div>}
    <h1>{big ?? 'Here we go…'}</h1>
    {question && <div className="tv-panel">{question}</div>}
    {small && <p className="tv-dim">{small}</p>}
    {clues?.length > 0 && <ClueList clues={clues} hue={hue} />}
    <Waiting list={waiting} hue={hue} />
  </div>
)
const ClueList = ({ clues, hue }) => (
  <div className="tv-clues">{clues.map((c, i) => <div key={i} className="tv-row" style={{ '--hue': hue(c.who), '--i': i }}><b>{c.who}</b><span>“{c.text}”</span></div>)}</div>
)

// ── 🃏 Cards ────────────────────────────────────────────────
function Piles({ piles, note, suit, burn }) {
  return (
    <div className="tv-col">
      <BurnFX burn={burn} />
      <div className="tv-piles">
        {piles.map((p) => (
          <div key={p.label} className="tv-pile">
            <div data-spot={p.back ? (p.label.includes('pond') ? 'pond' : 'deck') : 'pile'}>
              {p.back ? (p.count ? <CardBack /> : <div className="tv-gap" />) : p.cards.length ? <div key={p.cards[0].id} className="card-land"><Card c={p.cards[0]} /></div> : <div className="tv-gap" />}
            </div>
            <span className="tv-dim">{p.label}{p.count != null && ` · ${p.count}`}</span>
          </div>
        ))}
        {suit && <div className="tv-pile"><Suit s={suit} /><span className="tv-dim">Suit is now</span></div>}
      </div>
      {note && <p className="tv-note">{note}</p>}
    </div>
  )
}

function Snap({ pile, count, claims, last, hue }) {
  // The phones slam "SNAP!" for whoever won — do the same, once, if we saw it happen.
  const [seen] = useState(last?.match ?? null)
  const fresh = last && last.match !== seen ? last : null
  return (
    <div className="tv-col">
      <div className="tv-piles" data-spot="pile">
        {pile.length ? <div key={pile[0].id} className="card-land"><Card c={pile[0]} /></div> : <div className="tv-gap" />}
      </div>
      {claims.length > 0
        ? <h1>🥁 SNAP! Who was fastest…? {claims.map((p) => <span key={p} className="tv-person" style={{ '--hue': hue(p) }}>✋ {p}</span>)}</h1>
        : fresh
          ? <div className="tv-waiting">{fresh.times.map((t, i) => <span key={t.name} className={`tv-person${i ? '' : ' done'}`} style={{ '--hue': hue(t.name) }}>{['🥇', '🥈', '🥉'][i] ?? ''} {t.name} {t.time}</span>)}</div>
          : <p className="tv-dim">{count ? `${count} in the middle` : 'Flip to start'}</p>}
      {fresh && <SnapSlam key={fresh.match} snap={fresh} />}
    </div>
  )
}

function SnapSlam({ snap }) {
  const gone = useAfter(2700)
  if (gone) return null
  return <FXShow myId="📺" spec={{ kind: 'slam', tone: 'snap', title: 'SNAP!', big: true, sound: 'snap', sub: `${snap.winner} got it! ⚡ ${snap.times[0]?.time} · +${snap.count}` }} />
}

const Tableau = ({ rows }) => (
  <div className="tv-tableau" data-spot="pile">
    {rows.map((r) => (
      <div key={r.suit}><Suit s={r.suit} />{r.cards.length ? r.cards.map((c) => <Card key={c.id} c={c} />) : <span className="tv-dim">waiting for the 7{r.suit}</span>}</div>
    ))}
  </div>
)

const Trick = ({ trump, plays }) => (
  <div className="tv-col">
    <p className="tv-note">Trumps <Suit s={trump} /></p>
    <div className="tv-piles" data-spot="pile">
      {plays.length === 0 && <div className="tv-gap" />}
      {plays.map((p) => (
        <div key={p.who} className={`tv-pile${p.win ? ' win' : ''}`}><div className="card-land"><Card c={p} /></div><span>{p.win ? '👑 ' : p.leading ? '⬆️ ' : ''}{p.who}</span></div>
      ))}
    </div>
  </div>
)

const Combo = ({ cards, who, text }) => (
  <div className="tv-col">
    <div key={cards.map((c) => c.id).join()} className="tv-piles tight card-land" data-spot="pile">{cards.map((c) => <Card key={c.id} c={c} />)}</div>
    <p className="tv-note">{who} played {text}</p>
  </div>
)

function Poker({ board, pot, holes, winners, handNo, hue }) {
  const oddsKey = holes ? `${handNo}|${board.map((c) => c.label)}` : ''
  const odds = useMemo(() => {
    if (!oddsKey || Object.values(holes).some((h) => h.length !== 2)) return null
    return equity(holes, board, handNo) // same seed as the phones, so the same numbers
  }, [oddsKey]) // eslint-disable-line react-hooks/exhaustive-deps -- the key covers everything that changes the odds
  return (
    <div className="tv-col">
      <p className="tv-note">Pot 💰 {pot.toLocaleString('en-GB')}</p>
      <div className="tv-piles tight" data-spot="pile">
        {[0, 1, 2, 3, 4].map((i) => (board[i] ? <div key={board[i].id} className="card-land"><Card c={board[i]} /></div> : <div key={i} className="tv-gap" />))}
      </div>
      {odds && (
        <div className="tv-odds">
          {Object.keys(odds).map((p) => (
            <div key={p} style={{ '--hue': hue(p), flexGrow: Math.max(odds[p], 0.12) }}><b>{p} {Math.round(odds[p] * 100)}%</b>{board.length >= 3 && <small>{bestHand([...holes[p], ...board])?.name}</small>}</div>
          ))}
        </div>
      )}
      {winners.map((w) => <h1 key={w.name}>🏆 {w.name} +{w.amount}{w.hand && ` · ${w.hand}`}</h1>)}
    </div>
  )
}

function Stat({ label, chooser, low, rows, verdict, live }) {
  const [n, setN] = useState(live ? 0 : rows.length + 1)
  useEffect(() => {
    if (live && n > 0 && n <= rows.length) playSfx('flip')
    if (live && n > rows.length) playSfx('ding')
    if (n > rows.length) return
    const t = setTimeout(() => setN(n + 1), FLIP_MS)
    return () => clearTimeout(t)
  }, [n, rows.length, live])
  const done = n > rows.length
  return (
    <div className="tv-col">
      <h1>{chooser} picked {label}{low && <small className="tv-dim"> (lowest wins)</small>}</h1>
      <div className="tv-piles">
        {rows.map((r, i) => (
          <div key={r.who} className={`tv-stat${done && r.win ? ' win' : ''}${done && !r.win && !r.tie ? ' lose' : ''}`} style={{ visibility: i < n ? 'visible' : 'hidden' }}>
            <b>{r.who}</b>
            {r.photo ? <img src={r.photo.file} alt={r.name} /> : <span className="tv-huge">{r.pic}</span>}
            <span>{r.name}</span>
            <strong>{r.value}<small> {r.unit}</small></strong>
            {r.photo?.credit && <small className="tv-credit">📷 {r.photo.credit}</small>}
          </div>
        ))}
      </div>
      <h1 style={{ visibility: done ? 'visible' : 'hidden' }}>{verdict}</h1>
    </div>
  )
}

// ── 🗣️ Talking games ────────────────────────────────────────
const Clues = ({ cat, speaker, clues, hue, lap }) => (
  <div className="tv-col">
    <p className="tv-note">{cat} · clue {lap}</p>
    <h1>🎤 {speaker}, say your clue!</h1>
    <ClueList clues={clues} hue={hue} />
  </div>
)

// The same beats as the phones, then `then` (the calm version of the news).
function Drama({ steps, then, live, revealed, hue }) {
  const [at, setAt] = useState(0)
  useEffect(() => {
    if (!live) return
    const ts = steps.map((s, i) => setTimeout(() => { setAt(i); if (s.sound) playSfx(s.sound) }, s.at))
    return () => ts.forEach(clearTimeout)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once per reveal
  const settled = useSettled(revealed, live)
  if (settled) return <TvStage stage={then} hue={hue} />
  const s = steps[at]
  return <div key={at} className="tv-col tv-slam"><h1 className="tv-bigger">{s.title}</h1>{s.sub && <p className="tv-note">{s.sub}</p>}</div>
}
// Leave the last beat up for a moment before settling down.
function useSettled(revealed, live) {
  const [ok, setOk] = useState(!live)
  useEffect(() => {
    if (!revealed || ok) return
    const t = setTimeout(() => setOk(true), 2000)
    return () => clearTimeout(t)
  }, [revealed, ok])
  return ok
}

const Grid = ({ title, sub, words }) => (
  <div className="tv-col"><h1>{title}</h1>{sub && <p className="tv-dim">{sub}</p>}<div className="tv-grid">{words.map((w) => <span key={w} className="tv-panel">{w}</span>)}</div></div>
)
const Facts = ({ title, facts, gains, hue }) => (
  <div className="tv-col">
    <h1>{title}</h1>
    {facts.map((f, i) => <div key={i} className="tv-panel"><small>{f.label}</small>{f.text}</div>)}
    <Gains list={gains} hue={hue} />
  </div>
)

function DialStage({ title, card, target, needles = [], reveal, revealed, live, gains, waiting, hue }) {
  const open = reveal && revealed
  useEffect(() => {
    if (!reveal || !live) return
    playSfx(open ? 'ding' : 'drum')
  }, [reveal, open, live])
  return (
    <div className="tv-col tv-dial">
      <h1>{title}</h1>
      <Dial card={card} value={null} target={reveal ? target : null} needles={needles.map((n) => ({ ...n, hue: hue(n.name) }))} showBands={open} bandsIn={open} />
      {reveal && !open && <p className="tv-note">🥁 And the target is…</p>}
      {open && <Gains list={gains} hue={hue} />}
      <Waiting list={waiting} hue={hue} />
    </div>
  )
}

// Everyone's drawing at once. No words anywhere: the next player's got to guess!
const Drawings = ({ step, inkKey, list, hue }) => (
  <div className="tv-col">
    <h1>🖍️ Drawing… <small className="tv-dim">{step} · no blurting out what they are!</small></h1>
    <div className="tv-drawings" style={{ '--cols': list.length <= 4 ? list.length : Math.ceil(list.length / 2), '--size': list.length <= 4 ? 'min(48vh, 21vw)' : 'min(29vh, 17vw)' }}>
      {list.map((p) => <Drawing key={p.name} {...p} inkKey={inkKey} hue={hue} />)}
    </div>
  </div>
)
function Drawing({ name, done, ink, inkKey, hue }) {
  const live = useLiveInk(name, inkKey)
  return <div style={{ '--hue': hue(name) }}><Ink ink={done ? ink : live} /><b className={`tv-person${done ? ' done' : ''}`}>{done ? '✓' : '✏️'} {name}</b></div>
}

function Page({ page, of, by, ink, draw, text, verb, before, reacts, noise, mic, started, live, hue }) {
  const level = useNoise()
  const first = useRef(!live)
  useEffect(() => { // a new page (not the one that was up when we switched on)
    if (!first.current) playSfx(page === of - 1 ? 'ding' : 'pop')
    first.current = false
  }, [page, of])
  return (
    <div key={page} className="tv-col tv-page">
      <p className="tv-dim">Page {page + 1} of {of}{before && ` · was ${before}`}</p>
      <h1 style={{ '--hue': hue(by) }}>{by} {verb}</h1>
      {draw ? (ink ? <Ink ink={ink} /> : <div className="tv-panel">😶 (nothing)</div>) : <div className="tv-panel tv-bigger">{text}</div>}
      <div className="tv-reacts">{reacts.map((r) => <span key={r.emoji}>{r.emoji} {r.n}</span>)}</div>
      {mic && (
        <div className="laugh-meter">
          <span>🔊</span>
          <div className="laugh-bar"><i style={{ width: `${level}%` }} /><b style={{ left: `${noise}%` }} /></div>
          <small>{noise}</small>
        </div>
      )}
      {started && <p className="tv-note">It started as {started} 😂</p>}
    </div>
  )
}

function Fill({ question, topic, final, fill }) {
  const parts = question.split(/_{2,}/)
  return (
    <>
      <p className="tv-dim">{final ? '🔥 THE BIG FIB · triple points' : topic}</p>
      <h1>{parts.map((p, i) => <span key={i}>{p}{i < parts.length - 1 && <span className={`tv-blank${fill ? ' in' : ''}`}>{fill ?? '?'}</span>}</span>)}</h1>
    </>
  )
}
const Question = ({ options, small, waiting, hue, ...q }) => (
  <div className="tv-col">
    <Fill {...q} />
    {options && <div className="tv-grid">{options.map((o) => <span key={o} className="tv-panel">{o}</span>)}</div>}
    <p className="tv-note">{small}</p>
    <Waiting list={waiting} hue={hue} />
  </div>
)

const list = (a) => a.join(' & ')
function Josh({ steps, gains, voice, truthClip, live, hue, ...q }) {
  const [at, setAt] = useState(live ? 0 : steps.length)
  const [beat, setBeat] = useState(0)
  const cur = steps[at]
  useEffect(() => { if (voice) preloadVoice([truthClip]) }, [voice, truthClip])
  useEffect(() => {
    if (!cur) return
    if (at === 0) playSfx('drum')
    const ts = [
      setTimeout(() => setBeat(1), DRAMA_JO.pickers),
      setTimeout(() => {
        setBeat(2)
        const found = cur.pickers.length > 0
        if (cur.kind === 'truth') {
          playSfx(found ? 'fanfare' : 'sad')
          if (voice) playVoice([truthClip, found ? null : stockClip('nobody')])
        } else {
          playSfx('slam')
          if (voice && cur.kind === 'house') playVoice([stockClip('houseFib')])
        }
      }, DRAMA_JO.stamp),
      setTimeout(() => { setBeat(0); setAt(at + 1) }, cur.kind === 'truth' ? DRAMA_JO.truth : DRAMA_JO.lie),
    ]
    return () => ts.forEach(clearTimeout)
  }, [at]) // eslint-disable-line react-hooks/exhaustive-deps -- one option at a time
  const truth = steps.find((s) => s.kind === 'truth')
  if (!cur) return <div className="tv-col"><Fill {...q} fill={truth.text} /><Gains list={gains} hue={hue} /></div>
  const stamp = { truth: '✅ THE TRUTH!', house: "🤖 JOSHAGE'S FIB!", lie: `🤥 FIB! by ${list(cur.by)}` }[cur.kind]
  return (
    <div className="tv-col">
      <Fill {...q} fill={cur.kind === 'truth' && beat > 1 ? truth.text : undefined} />
      <div key={at} className="tv-panel tv-bigger">{cur.text}</div>
      <p className="tv-note" style={{ visibility: beat ? 'visible' : 'hidden' }}>{cur.pickers.length ? `${list(cur.pickers)} picked this` : 'Nobody picked this one'}</p>
      <h1 className={beat > 1 ? 'tv-slam' : ''} style={{ visibility: beat > 1 ? 'visible' : 'hidden' }}>{stamp}</h1>
      {cur.kind === 'truth' && beat > 1 && cur.pickers.length > 0 && <Confetti count={50} />}
    </div>
  )
}

const Gobble = ({ text, hint, judge, answer, winner, pts }) => (
  <div className="tv-col">
    <h1 className="tv-bigger">{text}</h1>
    {hint && <div className="tv-panel">💡 {hint}</div>}
    {answer
      ? <><div className="tv-panel tv-bigger">{answer}</div><h1>{winner ? `🎉 ${winner} got it! +${pts}` : 'Nobody got it 😅'}</h1></>
      : <p className="tv-dim">Say it OUT LOUD! Faster! · {judge} is the judge</p>}
  </div>
)

// ✂️ Dodgy Note: every note as BIG as it'll go. Tries each number of columns
// and keeps whichever gives the biggest letters with nothing falling off.
function Notes({ prompt, notes, big, sub, small, waiting, hue }) {
  const grid = useRef(null)
  const what = JSON.stringify(notes)
  useLayoutEffect(() => {
    const el = grid.current
    const fits = (cols, px) => {
      el.style.setProperty('--cols', cols)
      el.style.setProperty('--rows', Math.ceil(notes.length / cols))
      el.style.fontSize = `${px}px`
      return [...el.children].every((c) => c.scrollHeight <= c.clientHeight + 1 && c.scrollWidth <= c.clientWidth + 1)
    }
    const fit = () => {
      el.classList.add('measuring') // no tilts or slaps while we measure
      let best = { cols: 1, px: 10 }
      for (let cols = 1; cols <= Math.min(4, notes.length); cols++) {
        let lo = best.px, hi = Math.floor(el.clientHeight / 4)
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2)
          if (fits(cols, mid)) lo = mid
          else hi = mid - 1
        }
        if (lo > best.px) best = { cols, px: lo }
      }
      fits(best.cols, best.px)
      el.classList.remove('measuring')
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [what]) // eslint-disable-line react-hooks/exhaustive-deps -- `what` covers the notes
  return (
    <div className="tv-notes">
      <h1>{prompt}</h1>
      <div className="tv-notes-grid" ref={grid}>
        {notes.map((n) => (
          <div key={n.seed} className={n.best ? 'best' : ''}>
            <CutOutNote words={n.words} seed={n.seed} big={big} />
            {n.by && <p style={{ '--hue': hue(n.by) }}><b>{n.best && '🏆 '}{n.by}</b> · {n.votes} vote{n.votes === 1 ? '' : 's'}</p>}
          </div>
        ))}
      </div>
      {(sub || small) && <p className="tv-note">{sub || small}</p>}
      <Waiting list={waiting} hue={hue} />
    </div>
  )
}

const KINDS = {
  wait: Wait, text: Text, piles: Piles, snap: Snap, tableau: Tableau, trick: Trick, combo: Combo, poker: Poker, stat: Stat,
  clues: Clues, drama: Drama, grid: Grid, facts: Facts, dial: DialStage, page: Page, drawings: Drawings, question: Question, josh: Josh, gobble: Gobble, notes: Notes,
}
export default function TvStage({ stage, ...rest }) {
  const Kind = KINDS[stage.kind] ?? Wait
  return <Kind {...stage} {...rest} />
}
