import { useMove } from '../../engine/moves'
import { useState } from 'react'
import { useStorage } from '../../liveblocks.config'
import { SUITS, rankOf, nCards, isRed } from '../../lib/cards'
import { useTurns } from '../../engine/turns'
import { useAutoPass } from '../../engine/autoPass'
import { isPlayable } from './rules'
import GameTable, { Dealing } from '../../components/GameTable'
import AutoPassNotice from '../../components/AutoPassNotice'
import CardFace from '../../components/CardFace'
import CardBack from '../../components/CardBack'
import Hand from '../../components/Hand'
import WinnerScreen from '../../components/WinnerScreen'
import { Opponent, CardFan } from '../../components/Opponent'
import * as rules from './rules'


// ── Crazy Eights ───────────────────────────────────────────
// Shed your whole hand by matching the suit or rank of the top card. 8s are
// wild — play one and pick the suit everyone must follow.
export default function CrazyEightsBoard({ playerName }) {
  const myId = playerName
  const myHand = useStorage((root) => root.hands?.[myId] ?? [])
  const hands = useStorage((root) => root.hands)
  const deck = useStorage((root) => root.deck)
  const discardPile = useStorage((root) => root.discardPile)
  const declaredSuit = useStorage((root) => root.declaredSuit ?? '')
  const lastActionId = useStorage((root) => root.lastAction?.id ?? 0)

  const { currentTurn, playerOrder, isMyTurn, otherPlayers } = useTurns(myId)

  const [pendingEight, setPendingEight] = useState(null) // cardId of an 8 awaiting a suit choice

  const topCard = discardPile?.[0] ?? null

  const playCard = useMove(rules.playCard)
  const drawCard = useMove(rules.drawCard)
  const autoDraw = useMove(rules.autoDraw)
  const turnHand = hands?.[currentTurn] ?? []
  const winner = playerOrder.find((p) => (hands?.[p] ?? []).length === 0)
  const turnIsStuck = !!hands && !winner && turnHand.length > 0 && !turnHand.some((c) => isPlayable(c, topCard, declaredSuit))
  useAutoPass({ myId, currentTurn, order: playerOrder, stuck: turnIsStuck, act: autoDraw, watch: lastActionId })

  if (deck === null || !hands) {
    return <Dealing />
  }

  // Someone empties their hand → game over.
  if (winner) {
    const scores = playerOrder
      .map((p) => ({ name: p, count: (hands[p] ?? []).length }))
      .sort((a, b) => a.count - b.count)
      .map((s) => ({ name: s.name, detail: `${nCards(s.count)} left` }))
    return <WinnerScreen emoji="🎵" title={`${winner} wins Crazy Eights!`} scores={scores} />
  }

  function handleCardClick(card) {
    if (!isMyTurn) return
    if (!isPlayable(card, topCard, declaredSuit)) return
    if (rankOf(card) === '8') {
      setPendingEight(card.id) // need a suit before we can play it
    } else {
      playCard({ id: myId, cardId: card.id })
    }
  }

  return (
    <GameTable isMyTurn={isMyTurn} currentTurn={currentTurn} emoji="🎵" hideAfter={4000}>
      <div className="table-top">
        <div className="opponents">
          {otherPlayers.map((p) => (
            <Opponent key={p} name={p} sub={`${nCards((hands[p] ?? []).length)}`}>
              <CardFan count={(hands[p] ?? []).length} />
            </Opponent>
          ))}
        </div>
      </div>

      <div className="table-center">
        <div className="piles-area">
          <div className="pile-col" data-spot="deck">
            {deck.length > 0 || discardPile.length > 1 ? (
              <CardBack className="draw-pile-card" onClick={isMyTurn ? () => drawCard(myId) : undefined} />
            ) : (
              <div className="empty-pile">Empty</div>
            )}
            <span className="pile-label">Draw{deck.length > 0 ? ` · ${deck.length}` : ''}</span>
          </div>
          <div className="pile-col" data-spot="pile">
            {topCard
              ? <div key={topCard.id} className="card-land"><CardFace label={topCard.label} red={topCard.red} /></div>
              : <div className="empty-pile discard-empty">—</div>}
            {declaredSuit
              ? <span key={declaredSuit} className={`suit-badge${isRed(declaredSuit) ? ' red' : ''}`}>Now: {declaredSuit}</span>
              : <span className="pile-label">Discard</span>}
          </div>
        </div>

        {isMyTurn && !turnIsStuck && (
          <div className="action-buttons">
            <button className="action-btn draw-btn" onClick={() => drawCard(myId)}>Draw a card</button>
          </div>
        )}
        {turnIsStuck && <AutoPassNotice who={currentTurn} myId={myId} reason="can't match" action="drawing a card" />}
      </div>

      {/* Suit picker shown after choosing an 8 */}
      {pendingEight !== null && (
        <div className="modal-overlay" onClick={() => setPendingEight(null)}>
          <div className="modal-card suit-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">🎵 Crazy 8! Pick the new suit</div>
            <div className="suit-choices">
              {SUITS.map((s) => (
                <button
                  key={s}
                  className={`suit-choice ${isRed(s) ? 'red' : ''}`}
                  onClick={() => { playCard({ id: myId, cardId: pendingEight, chosenSuit: s }); setPendingEight(null) }}
                >
                  {s}
                </button>
              ))}
            </div>
            <button className="big-btn back-btn" onClick={() => setPendingEight(null)}>Cancel</button>
          </div>
        </div>
      )}

      <Hand
        cards={myHand}
        onCardClick={isMyTurn ? handleCardClick : undefined}
        isHighlighted={(card) => isMyTurn && isPlayable(card, topCard, declaredSuit)}
        showSort
        hint={isMyTurn ? 'Tap a glowing card to play it' : undefined}
      />
    </GameTable>
  )
}
