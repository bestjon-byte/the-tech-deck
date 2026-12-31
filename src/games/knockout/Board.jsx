import { useMove } from '../../engine/moves'
import { useEffect } from 'react'
import { seatsAfter } from '../../engine/turns'
import { useStorage } from '../../liveblocks.config'
import { suitOf, sortByValue, nCards, isRed } from '../../lib/cards'
import GameTable, { Dealing } from '../../components/GameTable'
import CardFace from '../../components/CardFace'
import Hand from '../../components/Hand'
import WinnerScreen from '../../components/WinnerScreen'
import { Opponent } from '../../components/Opponent'
import { useInCharge } from '../../engine/inCharge'
import { WHIST_SUITS, cardsForRound, legalWhistPlay, whistTrickWinner, cardValue } from './rules'
import * as rules from './rules'

const sortAcesHigh = (cards) => sortByValue(cards, cardValue)

// ── Knockout Whist ─────────────────────────────────────────
// Follow suit, win tricks, survive the round. Trumps beat everything; the
// player who wins the most tricks picks trumps for the next, shorter hand.
export default function KnockoutWhistBoard({ playerName }) {
  const myId = playerName
  const myHand = useStorage((root) => root.hands?.[myId] ?? [])
  const hands = useStorage((root) => root.hands)
  const whist = useStorage((root) => root.whist)
  const currentTurn = useStorage((root) => root.currentTurn ?? '')

  const playCard = useMove(rules.playCard)
  const holdCard = useMove(rules.holdCard)
  const resolveTrick = useMove(rules.resolveTrick)
  const pickTrump = useMove(rules.pickTrump)
  // The trick winner's phone clears the trick — or, if they're offline, the
  // next online player's phone does, so nobody gets stuck waiting.
  const trickWinner = whist?.trickWinner ?? ''
  const iClearTheTrick = useInCharge(myId, trickWinner, whist?.seating ?? [])
  const trickNow = rules.trickId(whist)
  useEffect(() => {
    if (trickWinner && iClearTheTrick) {
      const t = setTimeout(() => resolveTrick(trickNow), 1600)
      return () => clearTimeout(t)
    }
  }, [trickWinner, iClearTheTrick, resolveTrick, trickNow])

  if (!whist || !hands || !whist.phase) {
    return <Dealing />
  }

  if (whist.phase === 'gameOver') {
    return <WinnerScreen emoji="🎩" title={`${whist.champion} wins Knockout Whist!`} />
  }

  const { phase, trump, alive = [], seating = [], tricksWon = {}, trick = [], dogs = [], round = 1, trumpPicker = '', lastResult = '' } = whist
  const isMyTurn = currentTurn === myId && phase === 'play' && !trickWinner
  const leadSuit = whist.leadSuit || ''
  const amOut = !alive.includes(myId)
  const others = seatsAfter(seating, myId)

  // I'm the dog and I can choose to hold my card — as long as someone else can
  // still play this trick (I can't sit out an otherwise-empty trick).
  const playedNames = new Set(trick.map((t) => t.player))
  const trickSkips = whist.trickSkips ?? []
  // Who's winning the trick so far? Lit up while it's still being played, so
  // everyone can see the card to beat (the 👑 takes over once it's finished).
  const leading = !trickWinner && trick.length > 1 ? whistTrickWinner(trick, leadSuit, trump) : ''
  const someoneElseCanPlay = alive.some((p) => p !== myId && !playedNames.has(p) && !trickSkips.includes(p) && (hands[p] ?? []).length > 0)
  const iAmDog = dogs.includes(myId)
  const canHold = iAmDog && isMyTurn && (trick.length > 0 || someoneElseCanPlay)

  // Between rounds: the round's top player picks trumps for the next hand.
  if (phase === 'pickTrump') {
    const iPick = trumpPicker === myId
    return (
      <GameTable isMyTurn={iPick} currentTurn={trumpPicker} emoji="🎩">
        <div className="table-center">
          <p className="whist-result">{lastResult}</p>
          <p className="ask-label">Round {round} · {cardsForRound(round, seating.length)} card{cardsForRound(round, seating.length) === 1 ? '' : 's'} each</p>
          {iPick ? (
            <div className="suit-picker">
              <span className="ask-label">You won the most — look at your new hand and choose trumps</span>
              <div className="suit-choices">
                {WHIST_SUITS.map((s) => (
                  <button key={s} className={`suit-choice ${isRed(s) ? 'red' : ''}`} onClick={() => pickTrump({ id: myId, suit: s })}>{s}</button>
                ))}
              </div>
            </div>
          ) : (
            <p className="ask-empty-msg">Waiting for {trumpPicker} to choose trumps…</p>
          )}
          <div className="whist-standings">
            {seating.map((p) => (
              <span key={p} className={`whist-chip ${alive.includes(p) ? '' : 'out'}`}>
                {p}{dogs.includes(p) ? ' 🐶' : ''} · {alive.includes(p) ? 'in' : 'out'}
              </span>
            ))}
          </div>
        </div>
        <Hand
          cards={myHand}
          showSort
          sortWith={sortAcesHigh}
          hint={iPick ? "Your new hand — pick the suit you're strongest in" : undefined}
        />
      </GameTable>
    )
  }

  return (
    <GameTable isMyTurn={isMyTurn} currentTurn={currentTurn} emoji="🎩">
      <div className="table-top">
        <div className="opponents">
          {others.map((p) => (
            <Opponent
              key={p}
              name={`${p}${dogs.includes(p) ? ' 🐶' : ''}`}
              id={p}
              sub={alive.includes(p) ? `${nCards((hands[p] ?? []).length)} · ${tricksWon[p] ?? 0} won` : 'knocked out'}
            />
          ))}
        </div>
      </div>

      <div className="table-center">
        <div className="whist-info">
          <span className={`trump-badge${isRed(trump) ? ' red' : ''}`}>Trumps <b>{trump}</b></span>
          <span className="whist-round">Round {round} · you've won {tricksWon[myId] ?? 0} trick{(tricksWon[myId] ?? 0) === 1 ? '' : 's'}</span>
        </div>

        <div className={`whist-trick${alive.length > 4 ? ' many' : ''}`} data-spot="pile">
          {trick.length === 0
            ? <span className="trick-empty">{isMyTurn ? '👇 Lead any card' : 'Waiting for cards…'}</span>
            : trick.map((t) => (
                <div key={t.player} className={`whist-play${trickWinner === t.player ? ' winner' : ''}${trickWinner && trickWinner !== t.player ? ' loser' : ''}${leading === t.player ? ' leading' : ''}`}>
                  {trickWinner === t.player && <span className="trick-crown">👑</span>}
                  {leading === t.player && <span className="trick-leading">Winning</span>}
                  <div className="card-land"><CardFace label={t.label} red={t.red} /></div>
                  <span className="whist-play-name">{t.player === myId ? 'You' : t.player}{suitOf(t) === trump ? ' ⚡' : ''}</span>
                </div>
              ))}
        </div>

        {isMyTurn && iAmDog && (
          <div className="action-buttons">
            {canHold
              ? <button className="action-btn sort-btn" onClick={() => holdCard({ id: myId })}>🐶 Save my card for a later trick</button>
              : <span className="hand-hint">Last chance — you must play your card now</span>}
          </div>
        )}

        {amOut && <p className="ask-empty-msg">You're out — watching the rest of the game.</p>}
      </div>

      <Hand
        cards={myHand}
        onCardClick={isMyTurn ? (card) => { if (legalWhistPlay(card, myHand, leadSuit)) playCard({ id: myId, cardId: card.id }) } : undefined}
        isHighlighted={(card) => isMyTurn && legalWhistPlay(card, myHand, leadSuit)}
        showSort
        sortWith={sortAcesHigh}
        hint={isMyTurn ? (iAmDog ? 'Play your card, or hold it for a later trick' : (leadSuit ? `Follow ${leadSuit} if you can` : 'Your lead — tap a card')) : undefined}
      />
    </GameTable>
  )
}
