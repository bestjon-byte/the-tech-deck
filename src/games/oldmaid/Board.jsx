import { useMove } from '../../engine/moves'
import { useStorage } from '../../liveblocks.config'
import { nCards } from '../../lib/cards'
import { useTurns, seatsAfter } from '../../engine/turns'
import GameTable, { Dealing } from '../../components/GameTable'
import CardBack from '../../components/CardBack'
import Hand from '../../components/Hand'
import WinnerScreen from '../../components/WinnerScreen'
import { Opponent, CardFan } from '../../components/Opponent'
import * as rules from './rules'

// ── Old Maid ───────────────────────────────────────────────
// Throw away pairs. On your turn, take a hidden card from the next player. If
// it makes a pair, it goes too. Don't be the one left holding the lonely Queen!
export default function OldMaidBoard({ playerName }) {
  const myId = playerName
  const myHand = useStorage((root) => root.hands?.[myId] ?? [])
  const hands = useStorage((root) => root.hands)

  const { currentTurn, playerOrder, isMyTurn } = useTurns(myId)

  const takeCard = useMove(rules.takeCard)
  if (!hands) {
    return <Dealing />
  }

  // Game ends when a single card is left in play — its holder is the Old Maid.
  const totalCards = playerOrder.reduce((sum, p) => sum + (hands[p] ?? []).length, 0)
  if (playerOrder.length > 0 && totalCards <= 1) {
    const loser = playerOrder.find((p) => (hands[p] ?? []).length === 1)
    const scores = playerOrder
      .map((p) => ({ name: p, detail: p === loser ? '🙀 Old Maid!' : '✅ safe' }))
      .sort((a) => (a.name === loser ? 1 : -1))
    return <WinnerScreen emoji="🙅" rain="👵" title={loser ? `${loser} is stuck with the Old Maid!` : 'Game over!'} scores={scores} />
  }

  const target = rules.nextHolder(playerOrder, myId, hands)
  const takeFrom = isMyTurn && myHand.length > 0 ? target : null
  // Who is the current player taking from? (Their seat gets a "target" ring.)
  const victim = rules.nextHolder(playerOrder, currentTurn, hands)

  return (
    <GameTable isMyTurn={isMyTurn} currentTurn={currentTurn} emoji="🙅" hideAfter={4000}>
      <div className="table-top">
        <div className="opponents">
          {seatsAfter(playerOrder, myId).map((p) => {
            const n = (hands[p] ?? []).length
            return (
              <Opponent key={p} name={p} sub={n ? `${nCards(n)}${p === victim ? ' · 🎯' : ''}` : 'safe 😎'}>
                <CardFan count={n} />
              </Opponent>
            )
          })}
        </div>
      </div>

      <div className="table-center">
        {takeFrom ? (
          <div className="ask-ui">
            <div className="ask-step">🫣 Take a hidden card from <b>{takeFrom}</b></div>
            <div className="pick-row mini-cards">
              {(hands[takeFrom] ?? []).map((_, i) => (
                <CardBack
                  key={i}
                  className="pick-card"
                  onClick={() => takeCard({ fromId: takeFrom, toId: myId, index: i })}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="waiting-ui">
            <div className="waiting-text">
              {myHand.length === 0
                ? "You're safe! 😎"
                : victim === myId ? `👀 ${currentTurn} is picking one of YOUR cards…` : `${currentTurn} is taking a card from ${victim}…`}
            </div>
          </div>
        )}
      </div>

      <Hand cards={myHand} showSort hint="Pairs are thrown away for you" />
    </GameTable>
  )
}
