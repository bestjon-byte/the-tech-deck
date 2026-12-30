import { useEffect } from 'react'
import { useStorage } from '../../liveblocks.config'
import { useMove } from '../../engine/moves'
import { useInCharge } from '../../engine/inCharge'
import * as rules from './rules'
import { Dealing } from '../../components/GameTable'
import TopBar from '../../components/TopBar'
import CardFace from '../../components/CardFace'
import CardBack from '../../components/CardBack'
import Hand from '../../components/Hand'
import { OpponentBacks } from '../../components/Opponent'

// ── Free Play ──────────────────────────────────────────────
// The open table with no rules: deal, draw, play to the discard pile, undo,
// shuffle and sort.
export default function FreePlayBoard({ playerName }) {
  const myId = playerName
  const myHand = useStorage((root) => root.hands[myId] ?? [])
  const deck = useStorage((root) => root.deck)
  const discardPile = useStorage((root) => root.discardPile)

  const drawCard = useMove(rules.drawCard)
  const playCard = useMove(rules.playCard)
  const undoPlay = useMove(rules.undoPlay)
  const shuffleDiscardIntoDeck = useMove(rules.shuffleDiscardIntoDeck)

  // Two people drew the same card at once? One phone sorts it out.
  const hands = useStorage((root) => root.hands)
  const order = Object.keys(hands ?? {}).sort()
  const twins = rules.hasTwins(hands)
  const iFix = useInCharge(myId, order[0], order)
  const fixTwins = useMove(rules.fixTwins)
  useEffect(() => { if (twins && iFix) fixTwins(order) })

  if (deck === null) {
    return <Dealing />
  }

  const discardTop = discardPile[0] ?? null

  return (
    <div className="game-board">
      <TopBar />

      <div className="table-top">
        <OpponentBacks />
      </div>

      <div className="table-center">
        <div className="piles-area">
          <div className="pile-col">
            {deck.length > 0 ? (
              <CardBack className="draw-pile-card" onClick={() => drawCard(myId)} />
            ) : (
              <div className="empty-pile" onClick={() => drawCard(myId)}>Empty</div>
            )}
            <span className="pile-label">Draw {deck.length > 0 ? `· ${deck.length}` : ''}</span>
          </div>
          <div className="pile-col">
            {discardTop ? (
              <div key={discardTop.id} className="card-land"><CardFace label={discardTop.label} red={discardTop.red} /></div>
            ) : (
              <div className="empty-pile discard-empty">Discard</div>
            )}
            <span className="pile-label">Discard</span>
          </div>
        </div>

        <div className="action-buttons">
          {discardPile.length > 0 && (
            <button className="action-btn undo-btn" onClick={() => undoPlay(myId)}>Undo</button>
          )}
          {discardPile.length > 1 && (
            <button className="action-btn shuffle-btn" onClick={() => shuffleDiscardIntoDeck()}>Shuffle</button>
          )}
        </div>
      </div>

      <Hand
        cards={myHand}
        onCardClick={(card) => playCard(myId, card.id)}
        showSort
      />
    </div>
  )
}
