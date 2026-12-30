import { useState, useEffect, useRef } from 'react'
import { useStorage, useMutation, useOthers } from '../../liveblocks.config'
import TopBar from '../../components/TopBar'
import WinnerScreen from '../../components/WinnerScreen'
import { Confetti } from '../../components/FXLayer'
import { Avatar, WaitingFor, ScoreChips } from '../../components/TalkBits'
import { useInCharge } from '../../engine/inCharge'
import { useElapsed } from '../../lib/gameClock'
import { hueOf } from '../../lib/looks'
import { playSfx, playVoice, preloadVoice, stopVoice } from '../../lib/sfx'
import { useCalm } from '../../lib/motion'
import { questionClips, truthClip, stockClip } from '../rules/joshageVoice'
import { QUESTIONS } from '../words/joshageQuestions'
import { ABOUT_PROMPTS, aboutText } from '../words/aboutQuestions'
import { markSeen } from '../../lib/seen'
import {
  TIMERS, POINTS, MAX_LIE, keysOf, liarsOf, votersOf, standings, checkLie, fibIdeas, showText,
  rerollPrompt, submitTruths, editTruths, startQuestions, pickTopic, autoPick,
  submitLie, takeBackLie, startVote, castPick, toggleLike, reveal, nextQuestion,
} from '../rules/joshage'

// ── 🤥 Joshage board ────────────────────────────────────────
// Fill the blank with a fib, then find the truth among everyone's fibs.
// Rules + storage: games/rules/joshage.js. The host's phone (or the next
// online one) does the automatic moves and gets the hurry-up / next buttons.
// Clocks are counted on each phone from when IT saw the phase (no clock sync).

const GRACE = 5 // seconds after a clock hits 0 before the host's phone moves on anyway
const BEAT = { pickers: 700, stamp: 2100, lie: 3900, truth: 5200 } // the reveal, per option (ms)

// Run `fire` once when `when` becomes true.
function useOnce(when, fire) {
  const done = useRef(false)
  useEffect(() => {
    if (!when || done.current) return
    done.current = true
    fire()
  }, [when]) // eslint-disable-line react-hooks/exhaustive-deps -- once, with things as they are now
}

export default function JoshageBoard({ playerName: me, roomCode, onLeave }) {
  const s = useStorage((root) => root.joshage)
  const seats = useStorage((root) => root.playerOrder) ?? []
  const others = useOthers()
  const online = new Set([me, ...others.map((o) => o.presence.playerId)])
  const iRun = useInCharge(me, s?.host, seats)
  const hue = (name) => hueOf(name, seats.indexOf(name))
  const phase = s?.phase
  const q = s?.q ?? 0

  const doReroll = useMutation(({ storage }, slot) => rerollPrompt(storage, me, slot), [me])
  const doTruths = useMutation(({ storage }, answers) => submitTruths(storage, me, answers), [me])
  const doEditTruths = useMutation(({ storage }) => editTruths(storage, me), [me])
  const doStartQs = useMutation(({ storage }) => startQuestions(storage), [])
  const doPickTopic = useMutation(({ storage }, idx) => pickTopic(storage, me, idx, q), [me, q])
  const doAutoPick = useMutation(({ storage }) => autoPick(storage, q), [q])
  const doLie = useMutation(({ storage }, text) => submitLie(storage, me, text, q), [me, q])
  const doTakeBack = useMutation(({ storage }) => takeBackLie(storage, me, q), [me, q])
  const doVote = useMutation(({ storage }) => startVote(storage, q), [q])
  const doPick = useMutation(({ storage }, id) => castPick(storage, me, id, q), [me, q])
  const doLike = useMutation(({ storage }, id) => toggleLike(storage, me, id, q), [me, q])
  const doReveal = useMutation(({ storage }) => reveal(storage, q), [q])
  const doNext = useMutation(({ storage }) => nextQuestion(storage, q), [q])

  // Big moments play out live only if we were watching when they happened.
  const phaseKey = `${s?.qid}:${phase}`
  const [lastKey, setLastKey] = useState(phaseKey)
  const [liveKey, setLiveKey] = useState(null)
  if (phaseKey !== lastKey) {
    setLastKey(phaseKey)
    setLiveKey(phaseKey)
  }
  const live = liveKey === phaseKey

  // A new question → a ping, and the host's phone reads it out (🎙️ recorded
  // clips — see rules/joshageVoice.js). Clips are fetched a phase early.
  const voiceOn = s?.settings?.voice === 'on'
  const speaker = iRun && voiceOn
  useEffect(() => {
    if (!live || phase !== 'lie') return
    playSfx('turn')
    if (speaker) {
      const clips = questionClips(s.item, { q, total: s.total })
      const t = setTimeout(() => playVoice(clips), 400)
      return () => clearTimeout(t)
    }
  }, [live, phase, phaseKey]) // eslint-disable-line react-hooks/exhaustive-deps -- once per question
  useEffect(() => {
    if (!speaker) return
    if (phase === 'pick') preloadVoice((s.choices ?? []).map((i) => questionClips({ text: QUESTIONS[i].text }, { q, total: s.total })).flat())
    if (phase === 'vote') preloadVoice([truthClip(s.item)])
  }, [speaker, phaseKey]) // eslint-disable-line react-hooks/exhaustive-deps -- once per phase
  useEffect(() => stopVoice, [])

  // Remember the questions we've had, so the next game asks different ones.
  // (Keep = always leaves plenty of unseen ones to pick from.)
  const { idx, about } = s?.item ?? {}
  useEffect(() => { if (idx != null) markSeen('trivia', [QUESTIONS[idx].text], QUESTIONS.length - 50) }, [idx])
  useEffect(() => { if (about != null) markSeen('about', [ABOUT_PROMPTS[about].text], ABOUT_PROMPTS.length) }, [about])

  if (!phase) {
    return (
      <div className="game-board talk-board">
        <TopBar roomCode={roomCode} onLeave={onLeave} />
        <p className="talk-sub" style={{ marginTop: 40 }}>Warming up the fib machine…</p>
      </div>
    )
  }

  if (phase === 'over') {
    const order = standings(s)
    const best = s.scores[order[0]] ?? 0
    const winners = order.filter((p) => s.scores[p] === best)
    const st = (p) => s.stats?.[p] ?? {}
    return (
      <WinnerScreen
        className="talk"
        emoji="🤥"
        title={winners.length > 1 ? `${winners.join(' & ')} win!` : winners[0] === me ? 'You win! 🎉' : `${winners[0]} wins!`}
        scores={order.map((p) => ({
          name: p,
          medal: s.scores[p] === best ? '🥇' : undefined,
          detail: `${s.scores[p].toLocaleString()} · ✅${st(p).found ?? 0} 🤥${st(p).fooled ?? 0}${st(p).likes ? ` ❤️${st(p).likes}` : ''}`,
        }))}
        onLeave={onLeave}
      />
    )
  }

  const hostName = online.has(s.host) ? s.host : seats.find((p) => online.has(p))
  const topic = phase === 'truths' ? '👨‍👩‍👧 All about us' : phase === 'pick' ? '🎭 Choosing a topic' : s.item?.topic
  const common = { s, me, hue, online, iRun }

  return (
    <div className="game-board talk-board jo-board">
      <TopBar roomCode={roomCode} onLeave={onLeave} />
      <div className="talk-strip">
        <span className="talk-round">{q ? `Question ${q} of ${s.total}` : 'Getting ready'}</span>
        <span className="talk-cat">{topic}</span>
        {s.mult > 1 && <span className={`jo-mult m${s.mult}`}>×{s.mult}</span>}
      </div>

      <div className="talk-main">
        {phase === 'truths' && (
          <TruthsPhase {...common} onReroll={doReroll} onSubmit={doTruths} onEdit={doEditTruths} onStart={doStartQs} />
        )}
        {phase === 'pick' && <PickPhase key={phaseKey} {...common} onPick={doPickTopic} onAuto={doAutoPick} />}
        {phase === 'lie' && <LiePhase key={phaseKey} {...common} onLie={doLie} onTakeBack={doTakeBack} onVote={doVote} />}
        {phase === 'vote' && <VotePhase key={phaseKey} {...common} onPick={doPick} onLike={doLike} onReveal={doReveal} />}
        {phase === 'reveal' && (
          <RevealPhase key={phaseKey} {...common} live={live} hostName={hostName} speaker={speaker} onNext={doNext} />
        )}
      </div>
    </div>
  )
}

// ── Bits ────────────────────────────────────────────────────

// The question, with the blank drawn as a gap (or filled in at the reveal).
function QuestionCard({ s, fill, big }) {
  const parts = (s.item?.text ?? '').split(/_{2,}/)
  return (
    <div className={`jo-question${big ? ' big' : ''}${s.mult === 3 ? ' final' : ''}`}>
      {s.mult === 3 && <div className="jo-final-tag">🔥 THE BIG FIB · triple points</div>}
      <div className="jo-q-text">
        {parts.map((p, i) => (
          <span key={i}>
            {p}
            {i < parts.length - 1 && <span className={`jo-blank${fill ? ' filled' : ''}`}>{fill ?? ' ? '}</span>}
          </span>
        ))}
      </div>
    </div>
  )
}

function Clock({ left }) {
  if (left == null) return null
  const n = Math.max(0, left)
  return <div className={`scrib-clock${n <= 10 ? ' low' : ''}`}>⏱️ {n > 0 ? `${n}s` : "Time's up!"}</div>
}

// "⏭ Move on without Sam" — for the host, when someone's away or taking ages.
function HurryUp({ waiting, all, online, iRun, secs, elapsed, onGo }) {
  if (!iRun || waiting.length === 0 || waiting.length === all.length) return null
  const away = waiting.every((p) => !online.has(p))
  if (!away && !(secs == null && elapsed >= 45)) return null
  return (
    <div className="talk-host-row">
      <button className="talk-link" onClick={onGo}>⏭ Move on without {waiting.join(' & ')}</button>
    </div>
  )
}

function Watching({ s, children }) {
  return (
    <div className="talk-phase">
      <h2 className="talk-title small">👀 You're watching</h2>
      <p className="talk-sub">You joined after this game started — you're in from the next one!</p>
      {s.item && <QuestionCard s={s} />}
      {children}
    </div>
  )
}

// Press and hold to peek (so the people next to you can't see).
function HoldToPeek({ label, children }) {
  const [shown, setShown] = useState(false)
  const show = (e) => { e.preventDefault(); setShown(true) }
  const hide = () => setShown(false)
  return (
    <div
      className={`hold-card jo-peek${shown ? ' shown' : ''}`}
      onPointerDown={show} onPointerUp={hide} onPointerLeave={hide} onPointerCancel={hide}
      onContextMenu={(e) => e.preventDefault()}
      role="button"
    >
      {shown ? children : <span>👁️ {label}</span>}
    </div>
  )
}

// ── 👨‍👩‍👧 Truths: answer questions about yourself ─────────────
function TruthsPhase({ s, me, hue, online, iRun, onReroll, onSubmit, onEdit, onStart }) {
  const elapsed = useElapsed()
  const prompts = s[`pr:${me}`] ?? []
  const mine = s[`t:${me}`]
  const [answers, setAnswers] = useState(() => prompts.map(() => ''))
  const done = keysOf(s, 't:')
  const allIn = s.order.every((p) => done[p])
  const asked = prompts.join()
  useEffect(() => { markSeen('about', prompts.map((i) => ABOUT_PROMPTS[i].text), ABOUT_PROMPTS.length) }, [asked]) // eslint-disable-line react-hooks/exhaustive-deps -- asked covers prompts

  useEffect(() => {
    if (!iRun || !allIn) return
    const t = setTimeout(onStart, 1000)
    return () => clearTimeout(t)
  }, [iRun, allIn, onStart])

  const waiting = s.order.filter((p) => !done[p])
  const hurry = iRun && waiting.length > 0 && waiting.length < s.order.length && (waiting.every((p) => !online.has(p)) || elapsed >= 60)
  const hostRow = hurry && (
    <div className="talk-host-row">
      <button className="talk-link" onClick={onStart}>⏭ Start without {waiting.join(' & ')}</button>
    </div>
  )

  if (!s.order.includes(me)) return <Watching s={s}><WaitingFor players={s.order} done={done} hue={hue} online={online} verb="ready" allDone="Here we go…" /></Watching>

  if (mine) {
    return (
      <div className="talk-phase">
        <div className="scrib-sent">🔒</div>
        <h2 className="talk-title small">Your truths are locked away!</h2>
        <p className="talk-sub">Soon everyone will make up fibs about you… and try to sniff out the real answer.</p>
        <button className="talk-link" onClick={() => { setAnswers(mine); onEdit() }}>✏️ Change my answers</button>
        <WaitingFor players={s.order} done={done} hue={hue} online={online} verb="ready" allDone="Here we go… 🤥" />
        {hostRow}
      </div>
    )
  }

  const ready = answers.length === prompts.length && answers.every((a) => a.trim())
  return (
    <div className="talk-phase">
      <h2 className="talk-title">👨‍👩‍👧 All about YOU</h2>
      <p className="talk-sub">Answer <b>truthfully</b> — and keep it secret! Later everyone else will make up fibs about you and try to spot the real one. The weirder the truth, the more you score 😈</p>
      {prompts.map((idx, i) => (
        <div key={`${i}-${idx}`} className="jo-truth">
          <QuestionCard s={{ item: { text: aboutText(ABOUT_PROMPTS[idx], me) } }} />
          <input
            className="clue-input talk-wide"
            value={answers[i] ?? ''}
            maxLength={MAX_LIE}
            placeholder="The TRUTH…"
            onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <button className="talk-link" onClick={() => onReroll(i)}>🎲 Different question</button>
        </div>
      ))}
      <button className="big-btn create-btn talk-wide" disabled={!ready} onClick={() => { onSubmit(answers.map((a) => a.trim())); playSfx('pop') }}>
        🔒 Lock in my truth{prompts.length > 1 ? 's' : ''}
      </button>
      <WaitingFor players={s.order} done={done} hue={hue} online={online} verb="ready" allDone="Here we go…" />
      {hostRow}
    </div>
  )
}

// ── 🎭 Pick a topic ─────────────────────────────────────────
function PickPhase({ s, me, hue, online, iRun, onPick, onAuto }) {
  const elapsed = useElapsed()
  const secs = TIMERS[s.settings?.timer]?.pick ?? null
  const left = secs == null ? null : secs - elapsed
  const isPicker = s.picker === me
  const pickerAway = !online.has(s.picker)
  const randomChoice = () => s.choices[Math.floor(Math.random() * s.choices.length)]

  useEffect(() => { if (isPicker) playSfx('turn') }, [isPicker])
  // My clock ran out → pick for me.
  useOnce(isPicker && left != null && left <= 0, () => onPick(randomChoice()))
  // The picker's gone (or way past their time) → the host's phone picks.
  const overdue = (left != null && left <= -GRACE) || (pickerAway && elapsed >= 2)
  useOnce(iRun && overdue, onAuto)

  return (
    <div className="talk-phase">
      <h2 className="talk-title">{isPicker ? '🎭 You pick the topic!' : `🎭 ${s.picker} is picking…`}</h2>
      <p className="talk-sub">{isPicker ? 'Choose one. You won\'t know the question until you do!' : 'Get your fibbing face ready 🤥'}</p>
      <Clock left={left} />
      <div className="jo-topics">
        {s.choices.map((idx) => (
          <button key={idx} className="jo-topic" disabled={!isPicker} onClick={() => { onPick(idx); playSfx('pop') }} style={{ '--hue': hue(s.picker) }}>
            {QUESTIONS[idx].topic}
          </button>
        ))}
      </div>
      {isPicker && <button className="talk-link" onClick={() => onPick(randomChoice())}>🎲 Surprise me</button>}
      {!isPicker && <span className="talk-chip"><Avatar name={s.picker} hue={hue} size="sm" online={!pickerAway} />{s.picker}{pickerAway ? ' · 📵 away' : ''}</span>}
    </div>
  )
}

// ── 🤥 Write your fib ───────────────────────────────────────
const WHY = {
  truth: '😱 That\'s actually the TRUE answer (or too close)! Shh… now write a fib.',
  taken: 'Someone\'s already written that one! Think of a different fib.',
  empty: 'Write something first!',
}

function LiePhase({ s, me, hue, online, iRun, onLie, onTakeBack, onVote }) {
  const elapsed = useElapsed()
  const secs = TIMERS[s.settings?.timer]?.lie ?? null
  const left = secs == null ? null : secs - elapsed
  const liars = liarsOf(s)
  const lies = keysOf(s, 'lie:')
  const allIn = liars.length > 0 && liars.every((p) => lies[p])
  const subject = s.item?.subject
  const mine = lies[me]
  const othersLies = Object.entries(lies).filter(([p]) => p !== me).map(([, t]) => t)
  const [draft, setDraft] = useState('')
  const [why, setWhy] = useState(null)
  const [ideaAt, setIdeaAt] = useState(0)

  // Everyone's fibbed → shuffle the answers (one phone, after a beat).
  useEffect(() => {
    if (!iRun || !allIn) return
    const t = setTimeout(onVote, 900)
    return () => clearTimeout(t)
  }, [iRun, allIn, onVote])
  useOnce(iRun && left != null && left <= -GRACE, onVote)

  function send(text) {
    const reason = checkLie(s.item, text, othersLies)
    if (reason) {
      setWhy(reason)
      playSfx(reason === 'truth' ? 'zap' : 'buzz')
      return false
    }
    setWhy(null)
    onLie(text.trim())
    playSfx('pop')
    return true
  }
  function lieForMe() {
    const ideas = fibIdeas(s.item, me, s.qid, othersLies)
    if (!ideas.length) return
    setDraft(ideas[ideaAt % ideas.length])
    setIdeaAt((n) => n + 1)
    setWhy(null)
  }
  // Time's up → hand in what I've got (or one of Joshage's fibs).
  useOnce(!mine && liars.includes(me) && left != null && left <= 0, () => {
    if (draft.trim() && !checkLie(s.item, draft, othersLies)) onLie(draft.trim())
    else {
      const idea = fibIdeas(s.item, me, s.qid, othersLies)[0]
      if (idea) onLie(idea)
    }
  })

  const waiting = <WaitingFor players={liars} done={lies} hue={hue} online={online} verb="fibbed" allDone="Shuffling the fibs… 🃏" />
  const hurry = (
    <HurryUp waiting={liars.filter((p) => !lies[p])} all={liars} online={online} iRun={iRun} secs={secs} elapsed={elapsed} onGo={onVote} />
  )

  if (!s.order.includes(me)) return <Watching s={s}>{waiting}</Watching>

  if (subject === me) {
    return (
      <div className="talk-phase">
        <h2 className="talk-title">😈 It's all about you!</h2>
        <p className="talk-sub">Everyone's making up fibs about you. Sit tight — and no faces when the answers come up!</p>
        <QuestionCard s={s} big />
        <HoldToPeek label="Hold to peek at your answer"><b>{showText(s.item.answer)}</b></HoldToPeek>
        <Clock left={left} />
        {waiting}
        {hurry}
      </div>
    )
  }

  if (mine) {
    return (
      <div className="talk-phase">
        <QuestionCard s={s} big />
        <div className="answer-locked">
          <span>🤥 Your fib: <b>{showText(mine)}</b></span>
          <button className="talk-link" onClick={() => { setDraft(mine); onTakeBack() }}>Change</button>
        </div>
        <Clock left={left} />
        {waiting}
        {hurry}
      </div>
    )
  }

  return (
    <div className="talk-phase">
      <QuestionCard s={s} big />
      <p className="talk-sub">{subject ? `Write a believable fib about ${subject}!` : 'Write a fib to fill the blank — something believable enough to fool everyone!'}</p>
      <Clock left={left} />
      <form className="jo-lie-form talk-wide" onSubmit={(e) => { e.preventDefault(); send(draft) }}>
        <input
          className="clue-input"
          value={draft}
          maxLength={MAX_LIE}
          placeholder="Your fib…"
          enterKeyHint="send"
          autoComplete="off"
          onChange={(e) => { setDraft(e.target.value); setWhy(null) }}
        />
      </form>
      {why && <div className="jo-why">{subject && why === 'truth' ? `😱 That's the real answer! You know ${subject} too well… now write a fib.` : WHY[why]}</div>}
      <button className="big-btn create-btn talk-wide" onClick={() => send(draft)}>🤥 That's my fib!</button>
      <button className="talk-link" onClick={lieForMe}>🎲 Lie for me</button>
      {waiting}
      {hurry}
    </div>
  )
}

// ── 🔍 Find the truth ───────────────────────────────────────
function VotePhase({ s, me, hue, online, iRun, onPick, onLike, onReveal }) {
  const elapsed = useElapsed()
  const secs = TIMERS[s.settings?.timer]?.vote ?? null
  const left = secs == null ? null : secs - elapsed
  const voters = votersOf(s)
  const picks = keysOf(s, 'pick:')
  const allIn = voters.length > 0 && voters.every((p) => picks[p])
  const subject = s.item?.subject
  const canPick = voters.includes(me)
  const myPick = picks[me]
  const myLikes = s[`like:${me}`] ?? []

  useEffect(() => {
    if (!iRun || !allIn) return
    const t = setTimeout(onReveal, 1100)
    return () => clearTimeout(t)
  }, [iRun, allIn, onReveal])
  useOnce(iRun && left != null && left <= -GRACE, onReveal)

  const title = subject === me
    ? '🤐 Which one is the real you?'
    : canPick ? '🔍 Find the TRUTH!' : '🔍 Finding the truth…'
  const sub = subject === me
    ? 'Keep a straight face! Tap ❤️ on fibs that made you laugh.'
    : canPick ? 'Tap the answer you think is TRUE. Tap ❤️ on any fib you love.' : null

  return (
    <div className="talk-phase">
      <h2 className="talk-title small">{title}</h2>
      <QuestionCard s={s} />
      {sub && <p className="talk-sub small jo-vote-sub">{sub}</p>}
      <Clock left={left} />
      <div className="jo-options">
        {s.opts.map((o, i) => {
          const own = o.by.includes(me)
          const picked = myPick === o.id
          const liked = myLikes.includes(o.id)
          return (
            <div key={o.id} className={`jo-option${own ? ' own' : ''}${picked ? ' picked' : ''}`} style={{ '--i': i }}>
              <button
                className="jo-option-main"
                disabled={!canPick || own}
                onClick={() => { onPick(o.id); playSfx('pop') }}
              >
                <span className="jo-option-text">{showText(o.text)}</span>
                {own && <span className="jo-option-tag">✍️ your fib</span>}
                {picked && <span className="jo-option-tag pick">✔ your pick</span>}
              </button>
              {!own && s.order.includes(me) && (
                <button className={`jo-like${liked ? ' on' : ''}`} onClick={() => onLike(o.id)} aria-label="Like this answer">
                  {liked ? '❤️' : '🤍'}
                </button>
              )}
            </div>
          )
        })}
      </div>
      <WaitingFor players={voters} done={picks} hue={hue} online={online} verb="picked" allDone="Everyone's picked… 🥁" />
      <HurryUp waiting={voters.filter((p) => !picks[p])} all={voters} online={online} iRun={iRun} secs={secs} elapsed={elapsed} onGo={onReveal} />
    </div>
  )
}

// ── 🥁 The reveal ───────────────────────────────────────────
function RevealPhase({ s, me, hue, iRun, live, hostName, speaker, onNext }) {
  const calm = useCalm()
  const steps = s.steps ?? ['t']
  const [at, setAt] = useState(live && !calm ? 0 : steps.length)
  const [beat, setBeat] = useState(0)
  const picks = keysOf(s, 'pick:')
  const pickersOf = (id) => Object.keys(picks).filter((p) => picks[p] === id)
  const truth = s.opts.find((o) => o.kind === 'truth')

  useEffect(() => {
    if (at >= steps.length) return
    const isTruth = steps[at] === 't'
    const t1 = setTimeout(() => setBeat(1), BEAT.pickers)
    const t2 = setTimeout(() => {
      setBeat(2)
      const opt = s.opts.find((o) => o.id === steps[at])
      if (isTruth) {
        const found = pickersOf('t').length > 0
        playSfx(found ? 'fanfare' : 'sad')
        if (speaker) playVoice([truthClip(s.item), found ? null : stockClip('nobody')])
      } else {
        playSfx('slam')
        if (speaker && opt?.kind === 'house') playVoice([stockClip('houseFib')])
      }
    }, BEAT.stamp)
    const t3 = setTimeout(() => { setBeat(0); setAt((n) => n + 1) }, isTruth ? BEAT.truth : BEAT.lie)
    if (at === 0) playSfx('drum')
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [at]) // eslint-disable-line react-hooks/exhaustive-deps -- one option at a time

  const skip = () => { setBeat(0); setAt((n) => n + 1) }

  if (at < steps.length) {
    const opt = s.opts.find((o) => o.id === steps[at])
    const pickers = pickersOf(opt.id)
    return (
      <div className="talk-phase" onClick={skip}>
        <QuestionCard s={s} fill={opt.kind === 'truth' && beat >= 2 ? showText(truth.text) : undefined} />
        <div className="jo-reveal-count">{at + 1} / {steps.length}</div>
        <RevealCard key={opt.id} s={s} opt={opt} pickers={pickers} beat={beat} me={me} hue={hue} />
        {opt.kind === 'truth' && beat >= 2 && pickers.length > 0 && <Confetti count={40} />}
        <p className="talk-sub small">Tap to skip ⏩</p>
      </div>
    )
  }

  return <Results s={s} me={me} hue={hue} iRun={iRun} hostName={hostName} onNext={onNext} pickersOf={pickersOf} chosen={picks} />
}

function names(list, me) {
  const n = list.map((p) => (p === me ? 'you' : p))
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} & ${n[n.length - 1]}` : n[0] ?? ''
}

function RevealCard({ s, opt, pickers, beat, me, hue }) {
  const m = s.mult ?? 1
  let stamp, line
  if (opt.kind === 'truth') {
    stamp = '✅ THE TRUTH!'
    const subj = s.item?.subject
    const all = keysOf(s, 'pick:')
    const wrong = votersOf(s).filter((p) => all[p] && all[p] !== 't').length
    line = pickers.length
      ? `+${(POINTS.truth * m).toLocaleString()} to ${names(pickers, me)}!`
      : 'Nobody found it! 😱'
    if (subj && wrong) line += ` · ${subj === me ? 'You' : subj} +${(POINTS.hotSeat * m * wrong).toLocaleString()} for the fooling`
  } else if (opt.kind === 'house') {
    stamp = '🤖 JOSHAGE\'S FIB!'
    line = `Joshage made that one up. ${pickers.length > 1 ? 'Gotcha, all of you!' : 'Gotcha!'} 😏`
  } else {
    stamp = '🤥 FIB!'
    line = `Written by ${names(opt.by, me)} · +${(POINTS.fool * m * pickers.length).toLocaleString()}`
  }
  return (
    <div className={`jo-reveal-card ${opt.kind}${beat >= 2 ? ' stamped' : ''}`}>
      <div className="jo-rc-text">{showText(opt.text)}</div>
      <div className="jo-rc-pickers">
        {beat >= 1 && (pickers.length
          ? pickers.map((p, i) => (
            <span key={p} className="talk-chip jo-pop" style={{ '--i': i }}><Avatar name={p} hue={hue} size="sm" />{p === me ? 'You' : p}</span>
          ))
          : <span className="jo-nobody">Nobody picked this one</span>)}
      </div>
      {beat >= 2 && (
        <>
          <div className={`jo-stamp ${opt.kind}`}>{stamp}</div>
          <div className="jo-rc-line">{line}</div>
        </>
      )}
    </div>
  )
}

// ── 📊 After the reveal ─────────────────────────────────────
function Results({ s, me, hue, iRun, hostName, onNext, pickersOf, chosen }) {
  const likes = keysOf(s, 'like:')
  const optOf = (id) => s.opts.find((o) => o.id === id)
  const truth = s.opts.find((o) => o.kind === 'truth')
  const gains = s.gains ?? {}
  const rows = [...s.order].sort((a, b) => (gains[b] ?? 0) - (gains[a] ?? 0))
  const likesFor = (p) => Object.entries(likes).reduce((n, [v, ids]) => n + (v === p ? 0 : (ids ?? []).filter((id) => optOf(id)?.by.includes(p)).length), 0)
  const fooledBy = (p) => s.opts.filter((o) => o.by.includes(p)).reduce((n, o) => n + pickersOf(o.id).length, 0)
  const unpicked = s.opts.filter((o) => o.kind === 'lie' && pickersOf(o.id).length === 0)
  const last = s.q >= s.total
  const nextIsFinal = s.q + 1 === s.total && s.settings?.mode !== 'us'

  function detail(p) {
    const bits = []
    if (s.item?.subject === p) bits.push('😈 hot seat')
    const o = optOf(chosen[p])
    if (o?.kind === 'truth') bits.push('✅ found it')
    else if (o?.kind === 'lie') bits.push(`🙈 fell for ${names(o.by, me)}`)
    else if (o?.kind === 'house') bits.push('🤖 fell for Joshage')
    else if (s.item?.subject !== p) bits.push('😴 no pick')
    const f = fooledBy(p)
    if (f) bits.push(`🤥 fooled ${f}`)
    const l = likesFor(p)
    if (l) bits.push(`❤️${l}`)
    return bits.join(' · ')
  }

  return (
    <div className="talk-phase">
      <h2 className="talk-title small">📊 How did everyone do?</h2>
      <QuestionCard s={s} fill={showText(truth.text)} />
      <div className="vote-results">
        {rows.map((p) => (
          <div key={p} className="vote-result" style={{ '--hue': hue(p) }}>
            <Avatar name={p} hue={hue} size="sm" />
            <span className="vr-name">{p === me ? 'You' : p}</span>
            <span className="vr-voted">{detail(p)}</span>
            <span className={`vr-pts${gains[p] ? ' plus' : ''}`}>{gains[p] ? `+${gains[p].toLocaleString()}` : '0'}</span>
          </div>
        ))}
      </div>
      {unpicked.length > 0 && (
        <div className="jo-unpicked">
          <div className="jo-unpicked-title">Fibs nobody fell for</div>
          {unpicked.map((o) => <div key={o.id}>“{showText(o.text)}” — {names(o.by, me)}</div>)}
        </div>
      )}
      <ScoreChips scores={s.scores} me={me} hue={hue} />
      {iRun ? (
        <button className="big-btn create-btn talk-wide" onClick={onNext}>
          {last ? '🏆 Final scores' : nextIsFinal ? '🔥 THE BIG FIB ▶' : '▶ Next question'}
        </button>
      ) : (
        <p className="talk-sub">Waiting for {hostName ?? 'the host'} to carry on…</p>
      )}
    </div>
  )
}
