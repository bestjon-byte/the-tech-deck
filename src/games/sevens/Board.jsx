import { useMove } from '../../engine/moves'
import { useStorage } from '../../liveblocks.config'
import { VALUES, rankOf, suitOf, nCards, isRed } from '../../lib/cards'
import { useTurns } from '../../engine/turns'
import { useAutoPass } from '../../engine/autoPass'
import { suitRanges, canPlay, hasAnyMove, SUIT_ROWS } from './rules'
import GameTable, { Dealing } from '../../components/GameTable'
import AutoPassNotice from '../../components/AutoPassNotice'
import CardFace from '../../components/CardFace'
import Hand from '../../components/Hand'
import WinnerScreen from '../../components/WinnerScreen'
import { Opponent } from '../../components/Opponent'
import * as rules from './rules'


// ── Sevens (Fan Tan) ───────────────────────────────────────
// Build four rows out from the 7s — 6,5,4… down and 8,9,10… up. Play a card
// each turn if you can; if you can't, you pass (automatically!). First to
// empty their hand wins.
export default function SevensBoard({ playerName }) {
  const myId = playerName
  const myHand = useStorage((root) => root.hands?.[myId] ?? [])
  const hands = useStorage((root) => root.hands)
  const tableau = useStorage((root) => root.discardPile)
  const lastActionId = useStorage((root) => root.lastAction?.id ?? 0)

  const { currentTurn, playerOrder, isMyTurn, otherPlayers } = useTurns(myId)

  const ranges = suitRanges(tableau ?? [])

  const playCard = useMove(rules.playCard)
  const pass = useMove(rules.pass)
  const winner = playerOrder.find((p) => (hands?.[p] ?? []).length === 0)
  const turnHand = hands?.[currentTurn] ?? []
  const turnIsStuck = !!hands && !winner && turnHand.length > 0 && !hasAnyMove(turnHand, ranges)
  useAutoPass({ myId, currentTurn, order: playerOrder, stuck: turnIsStuck, act: pass, watch: lastActionId })

  if (!hands) {
    return <Dealing />
  }

  if (winner) {
    const scores = playerOrder
      .map((p) => ({ name: p, count: (hands[p] ?? []).length }))
      .sort((a, b) => a.count - b.count)
      .map((s) => ({ name: s.name, detail: `${nCards(s.count)} left` }))
    return <WinnerScreen emoji="🔢" title={`${winner} wins Sevens!`} scores={scores} />
  }

  return (
    <GameTable isMyTurn={isMyTurn} currentTurn={currentTurn} emoji="🔢">
      <div className="table-top">
        <div className="opponents">
          {otherPlayers.map((p) => (
            <Opponent key={p} name={p} sub={`${nCards((hands[p] ?? []).length)}`} />
          ))}
        </div>
      </div>

      <div className="table-center">
        <div className="tableau" data-spot="pile">
          {SUIT_ROWS.map((suit) => {
            const cards = (tableau ?? [])
              .filter((c) => suitOf(c) === suit)
              .sort((a, b) => VALUES.indexOf(rankOf(a)) - VALUES.indexOf(rankOf(b)))
            return (
              <div key={suit} className={`tableau-row${cards.length === 13 ? ' done' : ''}`}>
                <span className={`tableau-suit ${isRed(suit) ? 'red' : ''}`}>{suit}</span>
                <div className="tableau-cards">
                  {cards.length === 0
                    ? <span className="tableau-empty">waiting for the 7{suit}</span>
                    : cards.map((c) => <CardFace key={c.id} label={c.label} red={c.red} />)}
                </div>
              </div>
            )
          })}
        </div>

        {turnIsStuck && <AutoPassNotice who={currentTurn} myId={myId} />}
      </div>

      <Hand
        cards={myHand}
        onCardClick={isMyTurn ? (card) => { if (canPlay(card, ranges)) playCard({ id: myId, cardId: card.id }) } : undefined}
        isHighlighted={(card) => isMyTurn && canPlay(card, ranges)}
        showSort
        hint={isMyTurn && !turnIsStuck ? 'Tap a glowing card to play' : undefined}
      />
    </GameTable>
  )
}
