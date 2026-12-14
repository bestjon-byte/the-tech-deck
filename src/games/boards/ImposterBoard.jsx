import { useState, useEffect, useContext } from 'react'
import { useStorage, useMutation, useOthers } from '../../liveblocks.config'
import TopBar from '../../components/TopBar'
import WinnerScreen from '../../components/WinnerScreen'
import { Confetti } from '../../components/FXLayer'
import { GameContext } from '../../components/GameContext'
import { useInCharge } from '../../engine/inCharge'
import { hueOf } from '../../lib/looks'
import { playSfx } from '../../lib/sfx'
import { useCalm } from '../../lib/motion'
import {
  markSeen, giveAnswer, startClues, finishClue, skipToVote, moreClues, castVote, countVotes,
  makeGuess, nextRound, speakerAt, keysOf, secretFor, standings, POINTS,
} from '../rules/imposter'

// ── 🕵️ Imposter board ───────────────────────────────────────
// A TALKING game: the phone only does the secret bits (your word, your vote,
// the Imposter's last-chance guess) and keeps score. All the fun happens out
// loud round the table. Rules + storage: games/rules/imposter.js.
//
// The host's phone (or, if it's gone, the next online player's — useInCharge)
// does the automatic moves and gets the "skip" / "next round" buttons, so one
// locked phone can never stall the game.

export default function ImposterBoard({ playerName: me, roomCode, onLeave }) {
  const imp = useStorage((root) => root.imposter)
  const seats = useStorage((root) => root.playerOrder) ?? []
  const others = useOthers()
  const online = new Set([me, ...others.map((o) => o.presence.playerId)])
  const iRun = useInCharge(me, imp?.host, seats)
  const phase = imp?.phase
  const round = imp?.round ?? 0
  const players = imp?.speakOrder ?? []
  const isPlayer = players.includes(me)
  const hue = (name) => hueOf(name, seats.indexOf(name))

  const questions = imp?.settings?.mode === 'questions'
  const seen = keysOf(imp, 'seen:') // Questions mode: set when you've answered
  const answers = keysOf(imp, 'ans:')
  const votes = keysOf(imp, 'vote:')
  const allSeen = players.length > 0 && players.every((p) => seen[p])
  const allVoted = players.length > 0 && players.every((p) => votes[p])

  const doSeen = useMutation(({ storage }) => markSeen(storage, me, round), [me, round])
  const doAnswer = useMutation(({ storage }, text) => giveAnswer(storage, me, text, round), [me, round])
  const doStartClues = useMutation(({ storage }) => startClues(storage, round), [round])
  const doClue = useMutation(({ storage }, turn, text) => finishClue(storage, round, turn, text), [round])
  const doSkipToVote = useMutation(({ storage }) => skipToVote(storage, round), [round])
  const doMoreClues = useMutation(({ storage }) => moreClues(storage, round), [round])
  const doVote = useMutation(({ storage }, target) => castVote(storage, me, target, round), [me, round])
  const doCount = useMutation(({ storage }) => countVotes(storage, round), [round])
  const doGuess = useMutation(({ storage }, word, asHost) => makeGuess(storage, asHost ? '' : me, word, round), [me, round])
  const doNext = useMutation(({ storage }) => nextRound(storage, round), [round])

  // ── Automatic moves (ONE phone) ──
  // Everyone's seen their word → clues start.
  useEffect(() => {
    if (!iRun || phase !== 'reveal' || !allSeen) return
    const t = setTimeout(doStartClues, 900)
    return () => clearTimeout(t)
  }, [iRun, phase, allSeen, doStartClues])
  // Everyone's voted → count them (a short pause so the last voter sees their tick).
  useEffect(() => {
    if (!iRun || phase !== 'vote' || !allVoted) return
    const t = setTimeout(doCount, 1500)
    return () => clearTimeout(t)
  }, [iRun, phase, allVoted, doCount])

  // ── Sounds for big moments ──
  const speaker = speakerAt(imp)
  const myTurnToSpeak = phase === 'clues' && speaker === me
  useEffect(() => { if (myTurnToSpeak) playSfx('turn') }, [myTurnToSpeak, imp?.turn])
  useEffect(() => { if (phase === 'vote') playSfx('ding') }, [phase, round])

  // ── The big reveals: play the drama when the phase changes WHILE we watch ──
  // (A phone that opens mid-reveal skips straight to the result.)
  const phaseKey = `${imp?.roundId}:${phase}`
  const [lastKey, setLastKey] = useState(phaseKey)
  const [drama, setDrama] = useState(null)
  if (phaseKey !== lastKey) {
    const [prevRound, prevPhase] = lastKey.split(':')
    setLastKey(phaseKey)
    if (prevRound === imp?.roundId && prevPhase === 'vote' && (phase === 'guess' || phase === 'result')) setDrama({ kind: 'vote', key: phaseKey })
    else if (prevRound === imp?.roundId && prevPhase === 'guess' && phase === 'result') setDrama({ kind: 'guess', key: phaseKey })
    else setDrama(null)
  }

  const [scoresOpen, setScoresOpen] = useState(false)

  if (!phase) {
    return (
      <div className="game-board talk-board">
        <TopBar roomCode={roomCode} onLeave={onLeave} />
        <p className="talk-sub" style={{ marginTop: 40 }}>Shuffling the words…</p>
      </div>
    )
  }

  if (phase === 'over') {
    const order = standings(imp)
    const best = imp.scores[order[0]] ?? 0
    const winners = order.filter((p) => imp.scores[p] === best)
    const escapes = (p) => (imp.history ?? []).filter((h) => h.imposter === p && (!h.caught || h.guessed)).length
    const times = (p) => (imp.history ?? []).filter((h) => h.imposter === p).length
    return (
      <WinnerScreen
        className="talk"
        emoji="🕵️"
        title={winners.length > 1 ? `${winners.join(' & ')} win!` : winners[0] === me ? 'You win! 🎉' : `${winners[0]} wins!`}
        scores={order.map((p) => ({
          name: p,
          medal: imp.scores[p] === best ? '🥇' : undefined,
          detail: `${imp.scores[p]} pt${imp.scores[p] === 1 ? '' : 's'}${times(p) ? ` · 🕵️ ${escapes(p)}/${times(p)} escaped` : ''}`,
        }))}
        onLeave={onLeave}
      />
    )
  }

  const hostName = online.has(imp.host) ? imp.host : seats.find((p) => online.has(p))

  return (
    <div className="game-board talk-board imposter-board">
      <TopBar roomCode={roomCode} onLeave={onLeave} />

      <div className="talk-strip">
        <span className="talk-round">Round {round} of {imp.settings.rounds}</span>
        <span className="talk-cat">{imp.catEmoji} {imp.catName}</span>
        <button className="talk-scores-btn" onClick={() => setScoresOpen(true)}>🏆 Scores</button>
      </div>

      <div className="talk-main">
        {phase === 'reveal' && questions && (
          <AnswerPhase
            imp={imp} me={me} isPlayer={isPlayer} answers={answers} players={players} hue={hue}
            onAnswer={doAnswer} iRun={iRun} onStart={doStartClues} online={online}
          />
        )}
        {phase === 'reveal' && !questions && (
          <RevealPhase
            imp={imp} me={me} isPlayer={isPlayer} seen={seen} players={players} hue={hue}
            onSeen={doSeen} iRun={iRun} onStart={doStartClues} online={online}
          />
        )}
        {phase === 'clues' && (
          <CluesPhase
            imp={imp} me={me} isPlayer={isPlayer} speaker={speaker} hue={hue} online={online}
            iRun={iRun} onClue={doClue} onVoteNow={doSkipToVote}
          />
        )}
        {phase === 'vote' && (
          <VotePhase
            imp={imp} me={me} isPlayer={isPlayer} votes={votes} players={players} hue={hue} online={online}
            iRun={iRun} onVote={doVote} onCount={doCount} onMoreClues={doMoreClues} answers={answers}
          />
        )}
        {phase === 'guess' && (
          <GuessPhase imp={imp} me={me} hue={hue} online={online} iRun={iRun} onGuess={doGuess} />
        )}
        {phase === 'result' && (
          <ResultPhase imp={imp} me={me} hue={hue} iRun={iRun} hostName={hostName} onNext={doNext} answers={answers} />
        )}
      </div>

      {drama && <Drama key={drama.key} kind={drama.kind} imp={imp} me={me} hue={hue} onDone={() => setDrama(null)} />}
      {scoresOpen && <ScoresModal imp={imp} me={me} hue={hue} onClose={() => setScoresOpen(false)} />}
    </div>
  )
}

// ── Little building blocks ──────────────────────────────────

function Avatar({ name, hue, size = 'md', online = true }) {
  return (
    <span className={`talk-avatar ${size}${online ? '' : ' away'}`} style={{ '--hue': hue(name) }}>
      {(name[0] ?? '?').toUpperCase()}
    </span>
  )
}

// What's on YOUR secret card.
function SecretContent({ secret, big }) {
  if (secret.watching) return <div className="secret-word small">👀 You're watching this one</div>
  if (secret.question) {
    return (
      <>
        <div className="secret-label">Your question</div>
        <div className={`secret-question${big ? ' big' : ''}`}>{secret.question}</div>
      </>
    )
  }
  if (secret.imposter) {
    return (
      <>
        <div className={`secret-role${big ? ' big' : ''}`}><span className="secret-role-emoji">🕵️</span>You're the IMPOSTER</div>
        <div className="secret-help">You don't know the word. Listen, blend in, and bluff!</div>
        {secret.hint && <div className="secret-hint">💡 Hint: <b>{secret.hint}</b></div>}
      </>
    )
  }
  return (
    <>
      <div className="secret-label">Your word</div>
      <div className={`secret-word${big ? ' big' : ''}`}>{secret.word}</div>
    </>
  )
}

// Press and HOLD to see the secret — let go and it hides again, so nobody
// glancing at your phone can read it.
function HoldToSee({ children, cover, className = '', onShown }) {
  const [shown, setShown] = useState(false)
  const show = (e) => { e.preventDefault(); setShown(true); onShown?.() }
  const hide = () => setShown(false)
  return (
    <div
      className={`hold-card ${className}${shown ? ' shown' : ''}`}
      onPointerDown={show}
      onPointerUp={hide}
      onPointerLeave={hide}
      onPointerCancel={hide}
      onContextMenu={(e) => e.preventDefault()}
      role="button"
      aria-label="Hold to see your word"
    >
      {shown ? <div className="hold-inside">{children}</div> : cover}
    </div>
  )
}

function PeekBar({ secret }) {
  if (secret.watching) return null
  return (
    <HoldToSee className="peek-bar" cover={<span>👁️ Hold to peek at your {secret.question ? 'question' : 'word'}</span>}>
      <div className="peek-inside"><SecretContent secret={secret} /></div>
    </HoldToSee>
  )
}

// ── Phase 1: everyone looks at their word ───────────────────
function RevealPhase({ imp, me, isPlayer, seen, players, hue, onSeen, iRun, onStart, online }) {
  const [peeked, setPeeked] = useState(false)
  const secret = secretFor(imp, me)
  const waiting = players.filter((p) => !seen[p])
  const done = !!seen[me]
  return (
    <div className="talk-phase">
      <h2 className="talk-title">🤫 Your secret</h2>
      <p className="talk-sub">
        {imp.settings.mode === 'undercover'
          ? "One player has a slightly different word — and they don't know it! Could be you…"
          : 'Everyone gets the same word — except the Imposter.'}
      </p>

      {isPlayer ? (
        <HoldToSee
          className="secret-card"
          onShown={() => setPeeked(true)}
          cover={
            <div className="hold-cover">
              <div className="hold-emoji">👆</div>
              <div className="hold-text">Press &amp; hold<br />to see your word</div>
              <div className="hold-small">Keep it hidden from everyone else!</div>
            </div>
          }
        >
          <SecretContent secret={secret} big />
        </HoldToSee>
      ) : (
        <div className="secret-card"><div className="hold-inside"><SecretContent secret={secret} /></div></div>
      )}

      {isPlayer && (
        <button className="big-btn create-btn talk-wide" disabled={!peeked || done} onClick={onSeen}>
          {done ? '✓ Got it' : peeked ? '👍 Got it!' : 'Hold the card first'}
        </button>
      )}

      <div className="talk-waiting">
        {waiting.length === 0 ? 'Everyone has seen their word — here we go!' : (
          <>
            <span>Waiting for</span>
            {waiting.map((p) => (
              <span key={p} className="talk-chip"><Avatar name={p} hue={hue} size="sm" online={online.has(p)} />{p}</span>
            ))}
          </>
        )}
      </div>
      {iRun && waiting.length > 0 && players.some((p) => seen[p]) && (
        <button className="talk-link" onClick={onStart}>Start without them ▶</button>
      )}
    </div>
  )
}

// ── Questions mode, phase 1: read your question, type your answer ──
function AnswerPhase({ imp, me, isPlayer, answers, players, hue, onAnswer, iRun, onStart, online }) {
  const [draft, setDraft] = useState('')
  const secret = secretFor(imp, me)
  const mine = answers[me]
  const waiting = players.filter((p) => !answers[p])
  const lockIn = () => { if (draft.trim()) { onAnswer(draft); playSfx('pop') } }
  return (
    <div className="talk-phase">
      <h2 className="talk-title">❓ Your question</h2>
      <p className="talk-sub">Answer it honestly! One player has a different question… and doesn't know it. Could be you!</p>

      {isPlayer ? (
        <HoldToSee
          className="secret-card question"
          cover={
            <div className="hold-cover">
              <div className="hold-emoji">👆</div>
              <div className="hold-text">Press &amp; hold<br />to see your question</div>
              <div className="hold-small">Don't let anyone see it!</div>
            </div>
          }
        >
          <SecretContent secret={secret} big />
        </HoldToSee>
      ) : (
        <div className="secret-card question"><div className="hold-inside"><SecretContent secret={secret} /></div></div>
      )}

      {isPlayer && (mine ? (
        <div className="answer-locked">
          <span>✓ Your answer: <b>{mine}</b></span>
          <button className="talk-link" onClick={() => { setDraft(mine); onAnswer('') }}>Change</button>
        </div>
      ) : (
        <form className="clue-form talk-wide" onSubmit={(e) => { e.preventDefault(); lockIn() }}>
          <input className="clue-input" value={draft} maxLength={40} placeholder="Your answer…" onChange={(e) => setDraft(e.target.value)} />
          <button className="big-btn create-btn" disabled={!draft.trim()}>Lock in</button>
        </form>
      ))}
      {isPlayer && !mine && <p className="talk-sub small">Keep it short — a number, a name or a few words. Nobody sees it until everyone's answered.</p>}

      <div className="talk-waiting">
        {waiting.length === 0 ? 'Everyone has answered — here come the answers!' : (
          <>
            <span>{players.length - waiting.length}/{players.length} answered · waiting for</span>
            {waiting.map((p) => (
              <span key={p} className="talk-chip"><Avatar name={p} hue={hue} size="sm" online={online.has(p)} />{p}</span>
            ))}
          </>
        )}
      </div>
      {iRun && waiting.length > 0 && waiting.length < players.length && (
        <button className="talk-link" onClick={onStart}>Show the answers without them ▶</button>
      )}
    </div>
  )
}

// ── Phase 2: clues, one at a time round the table ──────────
function CluesPhase({ imp, me, isPlayer, speaker, hue, online, iRun, onClue, onVoteNow }) {
  const [draft, setDraft] = useState('')
  const secret = secretFor(imp, me)
  const turn = imp.turn ?? 0
  const n = imp.speakOrder.length
  const typed = imp.settings.clueStyle === 'type'
  const mine = speaker === me
  const lap = Math.floor(turn / n) + 1
  const laps = Math.ceil(imp.clueTurns / n)
  const send = () => { onClue(turn, draft); setDraft('') }

  return (
    <div className="talk-phase">
      {isPlayer && <PeekBar secret={secret} />}

      <div className={`speaker-card${mine ? ' mine' : ''}`} style={{ '--hue': hue(speaker) }}>
        <div className="speaker-top">Clue {turn + 1} of {imp.clueTurns}{laps > 1 ? ` · lap ${lap}` : ''}</div>
        <Avatar name={speaker} hue={hue} size="lg" online={online.has(speaker)} />
        <div className="speaker-name">{mine ? 'Your turn!' : `${speaker}'s turn`}</div>
        <div className="speaker-help">
          {mine
            ? (secret.imposter ? '🕵️ Bluff! Say something that fits… without knowing the word.' : `${typed ? 'Type' : 'Say'} ONE word about your word. Not too obvious — the Imposter is listening!`)
            : online.has(speaker) ? `🎧 Listen to ${speaker}'s clue…` : `📵 ${speaker}'s phone is away`}
        </div>
        {mine && typed && (
          <form className="clue-form" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) send() }}>
            <input className="clue-input" value={draft} maxLength={30} placeholder="Your clue…" onChange={(e) => setDraft(e.target.value)} autoFocus />
            <button className="big-btn create-btn" disabled={!draft.trim()}>Send</button>
          </form>
        )}
        {mine && !typed && (
          <button className="big-btn create-btn talk-wide" onClick={() => onClue(turn, '')}>✓ I've said my clue</button>
        )}
      </div>

      <ClueTable imp={imp} me={me} hue={hue} online={online} speaker={speaker} />

      {iRun && (
        <div className="talk-host-row">
          {!mine && <button className="talk-link" onClick={() => onClue(turn, '')}>Skip {speaker} ⏭</button>}
          <button className="talk-link" onClick={onVoteNow}>Go to the vote 🗳️</button>
        </div>
      )}
    </div>
  )
}

// Who's said a clue so far (and, in typed mode, what they said).
function ClueTable({ imp, me, hue, online, speaker, onPick, canPick, picked, votes, answers }) {
  const n = imp.speakOrder.length
  const turn = imp.turn ?? 0
  const clues = keysOf(imp, 'clue:')
  const typed = imp.settings.clueStyle === 'type'
  return (
    <div className={`clue-table${onPick ? ' pickable' : ''}`}>
      {imp.speakOrder.map((p, i) => {
        const said = Math.max(0, Math.ceil((turn - i) / n)) // how many clues they've given
        const words = Object.entries(clues).filter(([, c]) => c.who === p).sort((a, b) => a[0] - b[0]).map(([, c]) => c.text)
        const now = imp.phase === 'clues' && p === speaker
        const Row = onPick ? 'button' : 'div'
        return (
          <Row
            key={p}
            className={`clue-row${now ? ' now' : ''}${picked === p ? ' picked' : ''}${onPick ? '' : ' static'}`}
            style={{ '--hue': hue(p) }}
            {...(onPick ? { type: 'button', onClick: () => onPick(p), disabled: !canPick(p) } : {})}
          >
            <Avatar name={p} hue={hue} online={online.has(p)} />
            <span className="clue-name">{p}{p === me ? ' (you)' : ''}</span>
            <span className="clue-words">
              {answers
                ? <span className="answer-chip" style={{ '--i': i }}>{answers[p] ?? '—'}</span>
                : typed && words.length > 0
                ? words.map((w, k) => <span key={k} className="clue-word">“{w}”</span>)
                : votes ? null
                  : now ? <span className="clue-now">🎤 speaking…</span>
                    : said > 0 ? <span className="clue-done">{'✓'.repeat(Math.min(said, 4))}</span> : <span className="clue-wait">·</span>}
            </span>
            {picked === p
              ? <span className="clue-myvote">your vote</span>
              : votes && <span className={`clue-voted${votes[p] ? ' in' : ''}`}>{votes[p] ? '✓ voted' : 'thinking…'}</span>}
          </Row>
        )
      })}
    </div>
  )
}

// ── Phase 3: secret vote ───────────────────────────────────
function VotePhase({ imp, me, isPlayer, votes, players, hue, online, iRun, onVote, onCount, onMoreClues, answers }) {
  const questions = imp.settings.mode === 'questions'
  const secret = secretFor(imp, me)
  const mine = votes[me]
  const waiting = players.filter((p) => !votes[p])
  const canPick = (p) => isPlayer && p !== me
  const pick = (p) => { if (canPick(p)) { onVote(p); playSfx('pop') } }
  return (
    <div className="talk-phase">
      {questions ? (
        <div className="real-question">
          <div className="secret-label">The question was</div>
          <div className="real-question-text">{imp.word}</div>
          {me === imp.imposter && <div className="real-question-you">😬 That's not YOUR question… you're the Imposter! Defend your answer!</div>}
        </div>
      ) : isPlayer && <PeekBar secret={secret} />}
      <h2 className="talk-title">🗳️ Who's the Imposter?</h2>
      <p className="talk-sub">
        {!isPlayer ? 'The players are voting…'
          : questions ? (me === imp.imposter ? 'Vote for someone else to throw them off the scent… 😈' : "Whose answer doesn't fit? Make them explain it! Then tap your suspect.")
            : secret.imposter ? 'Vote for someone else to throw them off the scent… 😈' : 'Talk it over, then tap your suspect. You can change your mind until everyone has voted.'}
      </p>

      <ClueTable imp={imp} me={me} hue={hue} online={online} onPick={pick} canPick={canPick} picked={mine} votes={votes} answers={questions ? answers : null} />

      <div className="talk-waiting">
        {waiting.length === 0 ? 'All votes are in… 🥁' : (
          <>
            <span>{players.length - waiting.length}/{players.length} voted · waiting for</span>
            {waiting.map((p) => (
              <span key={p} className="talk-chip"><Avatar name={p} hue={hue} size="sm" online={online.has(p)} />{p}</span>
            ))}
          </>
        )}
      </div>

      {iRun && (
        <div className="talk-host-row">
          {!questions && <button className="talk-link" onClick={onMoreClues}>🔁 Another lap of clues</button>}
          {waiting.length > 0 && Object.keys(votes).length > 0 && (
            <button className="talk-link" onClick={onCount}>Count votes now ▶</button>
          )}
        </div>
      )}
    </div>
  )
}

// ── Phase 4: the caught Imposter's last chance ─────────────
function GuessPhase({ imp, me, hue, online, iRun, onGuess }) {
  const [pick, setPick] = useState('')
  const isImp = me === imp.imposter
  const undercover = imp.settings.mode === 'undercover'
  return (
    <div className="talk-phase">
      <div className="caught-banner" style={{ '--hue': hue(imp.imposter) }}>
        <Avatar name={imp.imposter} hue={hue} size="lg" online={online.has(imp.imposter)} />
        <div>
          <div className="caught-title">{isImp ? "You've been caught! 😱" : `${imp.imposter} is the Imposter!`}</div>
          <div className="caught-sub">
            {isImp
              ? (undercover ? <>Plot twist — <b>you</b> were the Imposter! Your word was <b>{imp.twin}</b>.</> : 'But you can still steal the win…')
              : `One last chance: if ${imp.imposter} guesses the word, they still get away with it! 🤫 No helping!`}
          </div>
        </div>
      </div>

      <h2 className="talk-title small">{isImp ? 'Which word was it?' : `${imp.imposter} is guessing…`}</h2>
      <div className="guess-grid">
        {imp.guessOptions.map((w) => (
          <button
            key={w}
            className={`guess-btn${pick === w ? ' picked' : ''}`} // never mark the answer — the Imposter could glance at your phone
            disabled={!isImp}
            onClick={() => { setPick(w); playSfx('pop') }}
          >
            {w}
          </button>
        ))}
      </div>
      {isImp && (
        <button className="big-btn create-btn talk-wide" disabled={!pick} onClick={() => onGuess(pick)}>
          {pick ? `🔒 Lock in "${pick}"` : 'Tap a word'}
        </button>
      )}
      {iRun && !isImp && !online.has(imp.imposter) && (
        <button className="talk-link" onClick={() => onGuess('', true)}>📵 {imp.imposter}'s phone is away — skip their guess</button>
      )}
    </div>
  )
}

// ── Phase 5: what happened ─────────────────────────────────
function ResultPhase({ imp, me, hue, iRun, hostName, onNext, answers }) {
  const escaped = !imp.caught || imp.guessed
  const undercover = imp.settings.mode === 'undercover'
  const questions = imp.settings.mode === 'questions'
  const last = imp.round >= imp.settings.rounds
  const iWasIt = imp.imposter === me
  const headline = iWasIt
    ? (!imp.caught ? (questions ? '😎 You had a different question — and got away with it!' : '😎 You got away with it!') : imp.guessed ? '😎 Caught… but you guessed it!' : '😩 You got caught!')
    : !imp.caught
      ? (imp.tie ? '🤝 A tie — the Imposter slipped away!' : '🕵️ The Imposter got away!')
      : imp.guessed ? '🕵️ Caught… but they guessed the word!' : '🎯 Imposter caught!'
  const happy = iWasIt ? escaped : !escaped
  return (
    <div className="talk-phase">
      {happy && <Confetti count={40} />}
      <h2 className={`talk-title result ${happy ? 'good' : 'bad'}`}>{headline}</h2>

      {questions ? (
        <div className="reveal-questions">
          <div className="reveal-box">
            <div className="reveal-label">Everyone's question</div>
            <div className="reveal-q">{imp.word}</div>
          </div>
          <div className="reveal-box imp" style={{ '--hue': hue(imp.imposter) }}>
            <div className="reveal-label">The Imposter's question</div>
            <div className="reveal-imp"><Avatar name={imp.imposter} hue={hue} size="sm" />{imp.imposter === me ? 'You!' : imp.imposter} <span className="reveal-small">answered <b>{answers[imp.imposter] ?? '—'}</b></span></div>
            <div className="reveal-q">{imp.twin}</div>
          </div>
        </div>
      ) : (
      <div className="reveal-pair">
        <div className="reveal-box">
          <div className="reveal-label">The word was</div>
          <div className="reveal-word">{imp.word}</div>
        </div>
        <div className="reveal-box imp" style={{ '--hue': hue(imp.imposter) }}>
          <div className="reveal-label">Imposter</div>
          <div className="reveal-imp"><Avatar name={imp.imposter} hue={hue} size="sm" />{imp.imposter === me ? 'You!' : imp.imposter}</div>
          <div className="reveal-small">{undercover ? <>had <b>{imp.twin}</b></> : 'had no word'}{imp.caught ? <> · guessed <b>{imp.guess || 'nothing'}</b></> : null}</div>
        </div>
      </div>
      )}

      <div className="vote-results">
        {[...imp.speakOrder].sort((a, b) => (imp.tally?.[b] ?? 0) - (imp.tally?.[a] ?? 0)).map((p) => {
          const got = imp.tally?.[p] ?? 0
          const pts = imp.points?.[p] ?? 0
          return (
            <div key={p} className={`vote-result${p === imp.imposter ? ' was-imp' : ''}${p === imp.accused ? ' accused' : ''}`} style={{ '--hue': hue(p) }}>
              <Avatar name={p} hue={hue} size="sm" />
              <span className="vr-name">{p}{p === imp.imposter && ' 🕵️'}</span>
              {questions && <span className="vr-answer">{answers[p] ?? '—'}</span>}
              <span className="vr-voted">{imp.votes?.[p] ? `→ ${imp.votes[p]}` : 'no vote'}</span>
              <span className="vr-got">{'🗳️'.repeat(Math.min(got, 6))}</span>
              <span className={`vr-pts${pts ? ' plus' : ''}`}>{pts ? `+${pts}` : '0'}</span>
            </div>
          )
        })}
      </div>

      <ScoreList imp={imp} me={me} hue={hue} />

      {iRun ? (
        <button className="big-btn create-btn talk-wide" onClick={onNext}>{last ? '🏆 Final scores' : `▶ Round ${imp.round + 1}`}</button>
      ) : (
        <p className="talk-sub">Waiting for {hostName ?? 'the host'} to start the next round…</p>
      )}
    </div>
  )
}

function ScoreList({ imp, me, hue }) {
  const order = standings(imp)
  const best = imp.scores[order[0]] ?? 0
  return (
    <div className="talk-scores">
      {order.map((p) => (
        <span key={p} className={`talk-score${p === me ? ' me' : ''}`} style={{ '--hue': hue(p) }}>
          <b>{best > 0 && imp.scores[p] === best ? '👑 ' : ''}{p}</b> {imp.scores[p]}
        </span>
      ))}
    </div>
  )
}

function ScoresModal({ imp, me, hue, onClose }) {
  const { openHelp } = useContext(GameContext) ?? {}
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">🏆 Scores after {imp.history?.length ?? 0} round{imp.history?.length === 1 ? '' : 's'}</div>
        <ScoreList imp={imp} me={me} hue={hue} />
        {(imp.history ?? []).length > 0 && (
          <div className="history-list">
            {imp.history.map((h) => (
              <div key={h.round} className="history-row">
                <span>R{h.round}</span>
                <span><b>{h.word}</b>{imp.settings.mode === 'undercover' ? ` / ${h.twin}` : ''}</span>
                <span>🕵️ {h.imposter} {!h.caught ? 'escaped' : h.guessed ? 'guessed it' : 'caught'}</span>
              </div>
            ))}
          </div>
        )}
        <p className="rules-text" style={{ fontSize: '0.8rem', marginTop: 10 }}>
          +{POINTS.caughtVote} for voting for the Imposter · +{POINTS.escape} for the Imposter if they get away with it (or guess the word)
        </p>
        <button className="big-btn create-btn" onClick={onClose}>Close</button>
        {openHelp && <button className="big-btn back-btn" onClick={() => { onClose(); openHelp() }}>How to play</button>}
      </div>
    </div>
  )
}

// ── 🥁 The dramatic reveal, on every phone at once ──────────
// kind 'vote'  : The votes are in… → who's voted out → were they the Imposter?
// kind 'guess' : The Imposter guesses… → right or wrong?
// Calm mode skips the build-up and shows the answer straight away.
function Drama({ kind, imp, me, hue, onDone }) {
  const calm = useCalm()
  const steps = kind === 'vote' ? voteSteps(imp, me) : guessSteps(imp, me)
  const [stage, setStage] = useState(calm ? steps.length - 1 : 0)

  useEffect(() => {
    if (calm) { playSfx(steps[steps.length - 1].sound); return }
    const timers = steps.map((s, i) => setTimeout(() => { setStage(i); if (s.sound) playSfx(s.sound) }, s.at))
    const total = steps[steps.length - 1].at + 2400
    timers.push(setTimeout(onDone, total))
    return () => timers.forEach(clearTimeout)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- runs once per reveal

  const s = steps[stage]
  return (
    <div className={`drama ${s.tone ?? ''}`} onClick={stage === steps.length - 1 ? onDone : undefined}>
      {s.confetti && <Confetti count={60} />}
      <div key={stage} className="drama-inner">
        {s.who && <span className="drama-avatar" style={{ '--hue': hue(s.who) }}>{s.who[0].toUpperCase()}</span>}
        <div className="drama-title">{s.title}</div>
        {s.sub && <div className="drama-sub">{s.sub}</div>}
      </div>
      {stage === steps.length - 1 && <div className="drama-tap">tap to continue</div>}
    </div>
  )
}

function voteSteps(imp, me) {
  const n = imp.tally?.[imp.accused] ?? 0
  const steps = [{ at: 0, title: '🗳️ The votes are in…', sound: 'drum' }]
  if (imp.tie) {
    steps.push({ at: 2400, title: "🤝 It's a TIE!", sub: 'Nobody is voted out…', sound: 'slam' })
    steps.push(imp.imposter === me
      ? { at: 4200, title: '😎 You were the Imposter!', sub: '…and you slipped away', who: me, tone: 'good', sound: 'fanfare', confetti: true }
      : { at: 4200, title: `🕵️ ${imp.imposter} was the Imposter!`, sub: '…and slipped away', who: imp.imposter, tone: 'bad', sound: 'sad' })
    return steps
  }
  steps.push({ at: 2400, title: imp.accused === me ? 'YOU' : imp.accused, sub: `voted out with ${n} vote${n === 1 ? '' : 's'}`, who: imp.accused, sound: 'slam' })
  if (imp.caught) {
    const q = imp.settings.mode === 'questions'
    steps.push(imp.accused === me
      ? { at: 4300, title: '😱 …IS THE IMPOSTER!', sub: q ? `Busted! Your question was “${imp.twin}”` : 'Busted! Quick — guess the word to steal the round…', who: me, tone: 'bad', sound: 'buzz' }
      : { at: 4300, title: '🎯 …IS THE IMPOSTER!', sub: q ? `Their question was “${imp.twin}”` : `Now ${imp.accused} gets one guess at the word…`, who: imp.accused, tone: 'good', sound: 'fanfare', confetti: true })
  } else {
    const iWasIt = imp.imposter === me
    steps.push({ at: 4300, title: '😬 …was INNOCENT!', sub: 'Wrong person!', who: imp.accused, tone: iWasIt ? 'good' : 'bad', sound: 'buzz' })
    steps.push(iWasIt
      ? { at: 6200, title: '😎 The Imposter was YOU!', sub: 'You got away with it!', who: me, tone: 'good', sound: 'fanfare', confetti: true }
      : { at: 6200, title: `🕵️ The Imposter was ${imp.imposter}!`, sub: 'They got away with it!', who: imp.imposter, tone: 'bad', sound: 'sad' })
  }
  return steps
}

function guessSteps(imp, me) {
  const mine = imp.imposter === me
  if (!imp.guess) return [{ at: 0, title: '⏱️ No guess!', sub: 'The detectives win this round!', tone: mine ? 'bad' : 'good', sound: mine ? 'sad' : 'fanfare', confetti: !mine }]
  return [
    { at: 0, title: mine ? 'You guess…' : `${imp.imposter} guesses…`, sub: `“${imp.guess}”?`, who: imp.imposter, sound: 'snapdrum' },
    imp.guessed
      ? { at: 2000, title: '✅ CORRECT!', sub: mine ? `It was ${imp.word} — you steal the round! 😎` : `It was ${imp.word} — the Imposter steals the round!`, who: imp.imposter, tone: mine ? 'good' : 'bad', sound: mine ? 'fanfare' : 'slam', confetti: mine }
      : { at: 2000, title: '❌ WRONG!', sub: `It was ${imp.word} — the detectives win!`, tone: mine ? 'bad' : 'good', sound: mine ? 'sad' : 'fanfare', confetti: !mine },
  ]
}
