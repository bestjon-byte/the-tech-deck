import { useState, useEffect } from 'react'
import { useStorage, useMutation, useOthers } from '../../liveblocks.config'
import { useTurns } from '../../engine/turns'
import { useInCharge } from '../../engine/inCharge'
import { useBotTurn, useBots } from '../../engine/bots'
import { nCards } from '../../lib/cards'
import { playSfx, buzz } from '../../lib/sfx'
import { useCalm } from '../../lib/motion'
import TopBar from '../../components/TopBar'
import TurnBanner from '../../components/TurnBanner'
import WinnerScreen from '../../components/WinnerScreen'
import { Opponent } from '../../components/Opponent'
import { getPack, statOf, showValue, unitOf } from '../packs'
import { chooseStat } from '../ai/statAttackBot'
import { pickStat, finishRound, pileOf, suddenDeath } from '../rules/statAttack'

// ── ⚡ Stat Attack board ────────────────────────────────────
// You only ever see YOUR top card. On your go, tap a stat; everyone's top
// card flips over and the best one wins the lot. Rules + storage:
// games/rules/statAttack.js. Packs: games/packs/.

const REVEAL_MS = 6500 // how long the result stays up before the next round starts by itself
const FLIP_GAP = 0.45 // seconds between each card turning over (matches the CSS)

export default function StatAttackBoard({ playerName: me, roomCode, onLeave }) {
  const sa = useStorage((root) => root.statAttack)
  const { playerOrder, otherPlayers } = useTurns(me)
  const bots = useBots()
  const others = useOthers()
  const calm = useCalm()
  const online = new Set([me, ...others.map((o) => o.presence.playerId)])

  const phase = sa?.phase
  const round = sa?.round ?? 0
  const chooser = sa?.chooser ?? ''
  const pack = getPack(sa?.pack)
  const res = phase === 'reveal' ? sa.result : null

  const doPick = useMutation(({ storage }, statId) => pickStat(storage, me, statId, round), [me, round])
  const doFinish = useMutation(({ storage }) => finishRound(storage, round), [round])

  // 🤖 A bot picks (or a phone that's gone gets picked for): its best-looking stat.
  const pickFor = useMutation(({ storage }, who, level) => {
    const s = storage.get('statAttack')
    if (!s || s.get('phase') !== 'pick' || s.get('chooser') !== who) return
    const p = getPack(s.get('pack'))
    const top = pileOf(s, who)[0]
    if (top == null) return
    pickStat(storage, who, chooseStat({ pack: p, card: p.cards[top], level }), s.get('round'))
  }, [])
  useBotTurn({ myId: me, currentTurn: chooser, playerOrder, act: pickFor, active: phase === 'pick', watch: round })

  // After the reveal, one phone moves on by itself (anyone can tap Next sooner).
  const iFinish = useInCharge(me, res?.winner ?? res?.chooser, playerOrder)
  const iCover = useInCharge(me, chooser, playerOrder) // picks for a chooser whose phone has gone
  useEffect(() => {
    if (!iFinish || phase !== 'reveal') return
    const t = setTimeout(doFinish, REVEAL_MS)
    return () => clearTimeout(t)
  }, [iFinish, phase, round, doFinish])

  // The flip-over only plays if we were watching when the stat was picked.
  const key = `${round}:${phase}`
  const [lastKey, setLastKey] = useState(key)
  const [live, setLive] = useState(false)
  if (key !== lastKey) {
    setLastKey(key)
    setLive(phase === 'reveal' && lastKey === `${round}:pick`)
  }

  // Sounds for the reveal: a flip per card, then the verdict.
  useEffect(() => {
    if (!live || !res) return
    const gap = calm ? 0 : FLIP_GAP * 1000
    const timers = res.plays.map((_, i) => setTimeout(() => playSfx('flip'), i * gap))
    timers.push(setTimeout(() => {
      if (res.winner === me) { playSfx('ding'); buzz(40) }
      else if (!res.winner) playSfx('slam')
      else if (res.plays.some((x) => x.p === me)) playSfx('whoosh')
    }, res.plays.length * gap + 150))
    return () => timers.forEach(clearTimeout)
  }, [live, res, me, calm])

  if (!phase) {
    return (
      <div className="game-board sa-board">
        <TopBar roomCode={roomCode} onLeave={onLeave} />
        <p className="lobby-sub" style={{ marginTop: 40 }}>Shuffling the pack…</p>
      </div>
    )
  }

  const count = (p) => pileOf(sa, p).length

  if (phase === 'over') {
    const scores = [...playerOrder]
      .sort((a, b) => count(b) - count(a))
      .map((p) => ({ name: p, detail: nCards(count(p)) }))
    return (
      <WinnerScreen
        emoji={pack.emoji}
        title={sa.endedBy === 'all' ? `${sa.winner} won every card!` : `${sa.winner} wins Stat Attack!`}
        scores={scores}
        onLeave={onLeave}
      />
    )
  }

  const myPile = pileOf(sa, me)
  const myTop = myPile.length ? pack.cards[myPile[0]] : null
  const myGo = phase === 'pick' && chooser === me
  const pot = sa.pot?.length ?? 0
  const chooserAway = phase === 'pick' && !bots[chooser] && !online.has(chooser)
  const limit = sa.limit
  const roundText = suddenDeath(sa) ? '⚡ Sudden death!' : limit === 'all' ? `Round ${round}` : `Round ${round} of ${limit}`

  return (
    <div className={`game-board sa-board pack-${pack.id}`}>
      <TopBar roomCode={roomCode} onLeave={onLeave} />
      <TurnBanner
        isMyTurn={myGo}
        currentTurn={chooser}
        emoji={pack.emoji}
        text={phase === 'reveal' ? revealBanner(res, me, pack) : myGo ? `${pack.emoji} Your pick!` : `⏳ ${chooser} is picking…`}
      />

      <div className="table-top">
        <div className="opponents">
          {otherPlayers.map((p) => (
            <Opponent key={p} name={p} active={phase === 'pick' && chooser === p}
              sub={count(p) ? `${nCards(count(p))}${bots[p] && chooser === p && phase === 'pick' ? ' · 🤔' : ''}` : 'out'}>
              <Stack count={count(p)} />
            </Opponent>
          ))}
        </div>
      </div>

      <div className="sa-status">
        <span>{roundText}</span>
        <span>You: <b>{nCards(myPile.length)}</b></span>
        {pot > 0 && <span className="sa-pot">🫙 {pot} in the middle</span>}
      </div>

      <div className="sa-main">
        {phase === 'pick' && (
          <>
            {myTop ? (
              <>
                <p className="sa-hint">
                  {myGo
                    ? <>Tap your <b>best</b> stat!{pot > 0 && <> The winner takes the <b>{pot}</b> in the middle too.</>}</>
                    : <>{chooser} is choosing a stat from their card…</>}
                </p>
                <StatCard pack={pack} card={myTop} onPick={myGo ? doPick : undefined} />
              </>
            ) : (
              <div className="sa-out">
                <div className="sa-out-emoji">😵</div>
                <b>You're out of cards!</b>
                <span>Watch who wins…</span>
              </div>
            )}
            {chooserAway && iCover && (
              <button className="big-btn join-btn" onClick={() => pickFor(chooser, 'medium')}>
                📵 {chooser}'s phone is away — 🎲 pick for them
              </button>
            )}
          </>
        )}

        {phase === 'reveal' && res && (
          <Reveal key={round} res={res} pack={pack} me={me} live={live} onNext={doFinish} />
        )}
      </div>
    </div>
  )
}

function revealBanner(res, me, pack) {
  if (!res) return ''
  const st = statOf(pack, res.stat)
  if (!res.winner) return `🤝 Draw on ${st.label}!`
  return res.winner === me ? `🏆 You win the round!` : `${res.winner} wins the round`
}

// A little stack of face-down cards for each opponent's seat.
function Stack({ count }) {
  if (!count) return null
  const shown = Math.min(count, 5)
  return (
    <div className="sa-stack" style={{ '--n': shown }}>
      {Array.from({ length: shown }, (_, i) => <span key={i} className="sa-stack-card" style={{ '--i': i }} />)}
    </div>
  )
}

// ── One card, the way it looks in the pack ─────────────────
// `onPick` makes the stats tappable; `chosen` lights one up.
export function StatCard({ pack, card, onPick, chosen }) {
  return (
    <div className={`sa-card pack-${pack.id}${onPick ? ' pickable' : ''}`} style={{ '--card-hue': (card.n * 47) % 360 }}>
      <div className="sa-card-head">
        <span className="sa-code">{card.code}</span>
        <span className="sa-name">{card.name}</span>
        <span className="sa-flag">{card.flag}</span>
      </div>
      <div className={`sa-pic${card.photo ? ' has-photo' : ''}`}>
        <span className="sa-pic-emoji">{card.pic}</span>
        {card.photo && <Photo card={card} className="sa-photo" />}
        {!pack.yearIsStat && card.year > 0 && <span className="sa-year">{card.year}</span>}
        {card.photo?.source && (
          <a className="sa-credit" href={card.photo.source} target="_blank" rel="noreferrer"
            onClick={(e) => e.stopPropagation()}>
            📷 {card.photo.author} · {card.photo.license}
          </a>
        )}
      </div>
      {card.fact && <p className="sa-fact">{card.fact}</p>}
      <div className="sa-stats">
        {pack.stats.map((st) => {
          const v = card.stats[st.id]
          const Row = onPick ? 'button' : 'div'
          return (
            <Row
              key={st.id}
              className={`sa-stat${chosen === st.id ? ' chosen' : ''}`}
              onClick={onPick ? () => onPick(st.id) : undefined}
            >
              <span className="sa-stat-label">
                {st.label}
                {st.better === 'low' && <small>{lowWins(st)}</small>}
              </span>
              <span className="sa-stat-value">{showValue(st, v)}<small>{unitOf(st, v)}</small></span>
            </Row>
          )
        })}
      </div>
      {pack.statNote && <p className="sa-stat-note">{pack.statNote}</p>}
    </div>
  )
}

// What a lower-wins stat says on the card ("oldest wins") — a stat can set its own `lowNote`
function lowWins(st) {
  return st.lowNote ?? (st.id === 'year' ? 'oldest wins' : st.id === 'weight' ? 'lightest wins' : 'lowest wins')
}

// A real photo (public/packs/<pack>/…). If it won't load, it hides and the emoji shows instead.
function Photo({ card, className }) {
  const [broken, setBroken] = useState(false)
  if (broken) return <span className="sa-row-pic">{card.pic}</span>
  return <img className={className} src={card.photo.file} alt={card.name} loading="lazy" draggable={false} onError={() => setBroken(true)} />
}

// ── The reveal: everyone's top card turns over, best one wins ──
function Reveal({ res, pack, me, live, onNext }) {
  const st = statOf(pack, res.stat)
  const n = res.plays.length
  const [showAll, setShowAll] = useState(null) // tap a row to see that whole card
  const [canSkip, setCanSkip] = useState(!live)
  useEffect(() => {
    if (canSkip) return
    const t = setTimeout(() => setCanSkip(true), n * FLIP_GAP * 1000 + 600)
    return () => clearTimeout(t)
  }, [canSkip, n])

  const won = res.winner ? n + res.potBefore : 0
  const expanded = showAll != null ? res.plays.find((x) => x.p === showAll) : null

  return (
    <div className={`sa-reveal${live ? ' live' : ''}`} style={{ '--n': n, '--gap': `${FLIP_GAP}s` }}>
      <div className="sa-picked">
        <span className="sa-picked-who">{res.chooser === me ? 'You' : res.chooser} picked</span>
        <span className="sa-picked-stat">{st.label}</span>
        {st.better === 'low' && <span className="sa-picked-note">{lowWins(st)}!</span>}
      </div>

      <div className="sa-rows">
        {res.plays.map((x, i) => {
          const card = pack.cards[x.card]
          const cls = res.winner === x.p ? ' win' : res.tied.includes(x.p) ? ' tie' : ' lose'
          return (
            <button key={x.p} className={`sa-row${cls}${x.p === me ? ' me' : ''}`} style={{ '--i': i }}
              onClick={() => setShowAll(showAll === x.p ? null : x.p)}>
              <span className="sa-row-who">{x.p === me ? 'You' : x.p}</span>
              <span className="sa-row-card">
                {card.photo ? <Photo card={card} className="sa-row-photo" /> : <span className="sa-row-pic">{card.pic}</span>}
                {card.name}
              </span>
              <span className="sa-row-value">
                {showValue(st, x.value)}<small>{unitOf(st, x.value)}</small>
                {res.winner === x.p && <span className="sa-crown">👑</span>}
              </span>
            </button>
          )
        })}
      </div>

      <div className={`sa-verdict${res.winner ? (res.winner === me ? ' me' : '') : ' draw'}`}>
        {res.winner
          ? <>{res.winner === me ? '🏆 You win' : `${res.winner} wins`} <b>{nCards(won)}</b>{res.potBefore > 0 ? ' (with the middle!)' : ''}</>
          : <>🤝 DRAW! The cards go in the middle — {res.chooser === me ? 'you pick' : `${res.chooser} picks`} again</>}
      </div>

      {expanded && (
        <div className="sa-expanded" onClick={() => setShowAll(null)}>
          <StatCard pack={pack} card={pack.cards[expanded.card]} chosen={res.stat} />
        </div>
      )}

      <div className="sa-next">
        {canSkip
          ? <button className="big-btn create-btn" onClick={onNext}>Next round ▶</button>
          : <span className="sa-next-wait">…</span>}
        <div className="sa-timer"><span key={res.round} style={{ animationDuration: `${REVEAL_MS}ms` }} /></div>
        <p className="sa-tap-tip">Tap a card to see all of it</p>
      </div>
    </div>
  )
}
