import { listOf, plural } from '../../lib/text'
import { useMove } from '../../engine/moves'
import { useState } from 'react'
import { useStorage } from '../../liveblocks.config'
import { rankOf, nCards } from '../../lib/cards'
import { useTurns } from '../../engine/turns'
import { useAutoPass } from '../../engine/autoPass'
import GameTable, { Dealing } from '../../components/GameTable'
import AutoPassNotice from '../../components/AutoPassNotice'
import CardBack from '../../components/CardBack'
import Hand from '../../components/Hand'
import WinnerScreen from '../../components/WinnerScreen'
import { Opponent, CardFan } from '../../components/Opponent'
import * as rules from './rules'

// ── Go Fish ────────────────────────────────────────────────
// A turn-based game. Notice it doesn't manage turns itself — it asks the
// shared turn engine "is it my turn?" (useTurns) and tells it "my turn is
// over" (advanceTurn). The Go-Fish-specific bit is only the asking/books rules.
// Every ask is announced with an 'ask' effect, so the whole table SEES
// "Joshua asks Dad: got any 7s?" and the answer — no shouting needed.
export default function GoFishBoard({ playerName }) {
  const myId = playerName
  const myHand = useStorage((root) => root.hands?.[myId] ?? [])
  const hands = useStorage((root) => root.hands)
  const deck = useStorage((root) => root.deck)
  const books = useStorage((root) => root.books)
  const lastActionId = useStorage((root) => root.lastAction?.id ?? 0)

  const { currentTurn, playerOrder, isMyTurn, otherPlayers } = useTurns(myId)

  const [selectedRank, setSelectedRank] = useState(null)
  const [pickedTarget, setPickedTarget] = useState(null)
  // Only one other player? Then there's nobody else to ask — pick them for you.
  const selectedTarget = otherPlayers.length === 1 ? otherPlayers[0] : pickedTarget

  const myRanks = [...new Set(myHand.map(rankOf))]
  const totalBooks = playerOrder.reduce((sum, p) => sum + (books?.[p] ?? []).length, 0)
  const gameOver = totalBooks >= 13

  const askForRank = useMove(rules.askForRank)
  const emptyHandMove = useMove(rules.emptyHandMove)
  const turnHand = hands?.[currentTurn] ?? []
  useAutoPass({
    myId,
    currentTurn,
    order: playerOrder,
    stuck: !!hands && !gameOver && playerOrder.includes(currentTurn) && turnHand.length === 0,
    act: emptyHandMove,
    watch: lastActionId,
  })

  function handleAsk() {
    if (!selectedRank || !selectedTarget) return
    askForRank({ askerId: myId, targetId: selectedTarget, rank: selectedRank })
    setSelectedRank(null)
    setPickedTarget(null)
  }

  if (deck === null || books === null || !hands) {
    return <Dealing />
  }

  if (gameOver) {
    const count = (p) => (books?.[p] ?? []).length
    const order = [...playerOrder].sort((a, b) => count(b) - count(a))
    const winners = order.filter((p) => count(p) === count(order[0]))
    const scores = order.map((p) => ({ name: p, detail: plural(count(p), 'book'), medal: winners.includes(p) ? '🥇' : undefined }))
    return <WinnerScreen emoji="🎣" title={winners.length > 1 ? `It's a tie! ${listOf(winners)} win!` : `${winners[0]} wins Go Fish!`} scores={scores} />
  }

  const myBooks = books?.[myId] ?? []
  const canAsk = isMyTurn && myHand.length > 0
  const turnIsStuck = turnHand.length === 0

  return (
    <GameTable isMyTurn={isMyTurn} currentTurn={currentTurn} emoji="🎣" hideAfter={4000}>
      {/* Opponents — on your turn, tap one to choose who to ask */}
      <div className="table-top">
        <div className="opponents">
          {otherPlayers.map((p) => {
            const n = (books?.[p] ?? []).length
            return (
              <Opponent
                key={p}
                name={p}
                sub={`${nCards((hands[p] ?? []).length)}${n ? ` · 📚 ${n}` : ''}`}
                onClick={canAsk && otherPlayers.length > 1 ? () => setPickedTarget(p === pickedTarget ? null : p) : undefined}
                selected={canAsk && selectedTarget === p}
              >
                <CardFan count={(hands[p] ?? []).length} />
              </Opponent>
            )
          })}
        </div>
      </div>

      <div className="table-center">
        {/* The pond — where you Go Fish from */}
        <div className="pond" data-spot="pond">
          {deck.length > 0 ? <CardBack className="draw-pile-card" /> : <div className="empty-pile discard-empty">Empty</div>}
          <span className="pile-label">🌊 Pond · {deck.length}</span>
        </div>

        {canAsk ? (
          <div className="ask-ui">
            <div className="ask-step">
              <span className="ask-num">1</span> Pick a number <span className="ask-hint">(or tap a card)</span>
            </div>
            <div className="rank-buttons">
              {myRanks.map((rank) => (
                <button
                  key={rank}
                  className={`rank-btn ${selectedRank === rank ? 'selected' : ''}`}
                  onClick={() => setSelectedRank(rank === selectedRank ? null : rank)}
                >
                  {rank}
                </button>
              ))}
            </div>
            {otherPlayers.length > 1 && (
              <>
                <div className="ask-step">
                  <span className="ask-num">2</span> Who will you ask? <span className="ask-hint">(or tap their seat)</span>
                </div>
                <div className="player-buttons">
                  {otherPlayers.map((pName) => (
                    <button
                      key={pName}
                      className={`player-btn ${selectedTarget === pName ? 'selected' : ''}`}
                      onClick={() => setPickedTarget(pName === pickedTarget ? null : pName)}
                    >
                      {pName}
                    </button>
                  ))}
                </div>
              </>
            )}
            <button
              className="big-btn ask-confirm-btn"
              onClick={handleAsk}
              disabled={!selectedRank || !selectedTarget}
            >
              {selectedRank && selectedTarget
                ? `🎣 Ask ${selectedTarget} for ${selectedRank}s`
                : !selectedRank ? 'Pick a number to ask for' : 'Pick who to ask'}
            </button>
          </div>
        ) : turnIsStuck ? (
          <AutoPassNotice
            who={currentTurn}
            myId={myId}
            reason="has no cards"
            action={deck.length > 0 ? 'fishing one from the pond' : 'passing'}
          />
        ) : (
          <div className="waiting-ui">
            <div className="waiting-text">{currentTurn} is choosing who to ask…</div>
          </div>
        )}

        {myBooks.length > 0 && (
          <div className="my-books">
            <div className="books-label">Your books · {myBooks.length}</div>
            <div className="book-ranks">
              {myBooks.map((rank) => (
                <span key={rank} className="book-chip">📚 {rank}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      <Hand
        cards={myHand}
        onCardClick={canAsk ? (card) => setSelectedRank(rankOf(card) === selectedRank ? null : rankOf(card)) : undefined}
        isHighlighted={(card) => canAsk && selectedRank === rankOf(card)}
        showSort
        hint={canAsk ? 'Tap a card to ask for that number' : undefined}
      />
    </GameTable>
  )
}
