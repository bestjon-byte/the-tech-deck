import { useMove } from '../../engine/moves'
import { useState, useMemo } from 'react'
import { useStorage, useMutation } from '../../liveblocks.config'
import { readPlayerOrder, seatsAfter } from '../../engine/turns'
import { useAutoPass } from '../../engine/autoPass'
import GameTable, { Dealing } from '../../components/GameTable'
import AutoPassNotice from '../../components/AutoPassNotice'
import CardFace from '../../components/CardFace'
import Hand from '../../components/Hand'
import WinnerScreen from '../../components/WinnerScreen'
import { Opponent, CardFan } from '../../components/Opponent'
import { useBotTurn, useBots } from '../../engine/bots'
import { chooseBigTwoMove } from './bot'
import { identifyCombo, isLegalPlay, describeCombo, sortForBigTwo, legalPlays, selectableCardIds, highlightHintIds } from './rules'
import { nCards } from '../../lib/cards'
import * as rules from './rules'

// ── Big Two ────────────────────────────────────────────────
// Empty your hand first to win. Beat the live combo with a bigger one of the
// same size (single/pair/triple/5-card hand), or Pass. Once every other
// active player has passed, the table clears and the last player to play
// leads again with anything.
export default function BigTwoBoard({ playerName }) {
  const myId = playerName
  const myHand = useStorage((root) => root.hands?.[myId] ?? [])
  const hands = useStorage((root) => root.hands)
  const bigTwo = useStorage((root) => root.bigTwo)
  const currentTurn = useStorage((root) => root.currentTurn ?? '')
  const playerOrder = useStorage((root) => root.playerOrder ?? [])
  const lastActionId = useStorage((root) => root.lastAction?.id ?? 0)
  const [selected, setSelected] = useState([])

  const play = useMutation(({ storage }, args) => rules.doPlay(storage, args), [])
  const pass = useMutation(({ storage }, args) => rules.doPass(storage, args), [])

  // 🤖 A bot's go: decide from the table as it is RIGHT NOW, then play or pass.
  const botMove = useMutation(({ storage }, botId, level) => {
    if (storage.get('currentTurn') !== botId) return
    const bt = storage.get('bigTwo')
    const handsObj = storage.get('hands')
    const finished = bt.get('finished') ?? []
    const stillIn = readPlayerOrder(storage).filter((p) => !finished.includes(p))
    if (stillIn.length <= 1 || !stillIn.includes(botId)) return // game over
    const move = chooseBigTwoMove({
      hand: handsObj.get(botId) ?? [],
      trickType: bt.get('trickType'),
      mustStartWith3D: bt.get('mustStartWith3D'),
      level,
      oppCounts: stillIn.filter((p) => p !== botId).map((p) => (handsObj.get(p) ?? []).length),
    })
    if (move) rules.doPlay(storage, { id: botId, cardIds: move.map((c) => c.id) })
    else rules.doPass(storage, { id: botId })
  }, [])

  const bots = useBots()
  const finishedNow = bigTwo?.finished ?? []
  useBotTurn({
    myId,
    currentTurn,
    playerOrder,
    act: botMove,
    active: !!bigTwo?.finished && playerOrder.filter((p) => !finishedNow.includes(p)).length > 1,
    watch: lastActionId,
  })

  const autoPass = useMove(rules.autoPass)
  const turnHand = hands?.[currentTurn]
  const turnIsStuck = useMemo(() => {
    if (!bigTwo?.trickType || !turnHand || bots[currentTurn]) return false
    if ((bigTwo.finished ?? []).includes(currentTurn)) return false
    return legalPlays(turnHand, bigTwo.trickType, bigTwo.mustStartWith3D).length === 0
  }, [bigTwo, turnHand, bots, currentTurn])
  useAutoPass({ myId, currentTurn, order: playerOrder, stuck: turnIsStuck, act: autoPass, watch: lastActionId })

  // Every legal move in my hand (searched once per change, not on every tap).
  const isMyTurnNow = currentTurn === myId
  const trickNow = bigTwo?.trickType ?? null
  const must3D = bigTwo?.mustStartWith3D ?? false
  const plays = useMemo(
    () => (isMyTurnNow ? legalPlays(myHand, trickNow, must3D) : []),
    [isMyTurnNow, myHand, trickNow, must3D],
  )

  if (!bigTwo || !hands || !playerOrder.length) {
    return <Dealing />
  }

  const { currentTrick = [], trickType = null, leader = '', finished = [], mustStartWith3D = false } = bigTwo
  const others = seatsAfter(playerOrder, myId)
  const isMyTurn = currentTurn === myId
  const iAmFinished = finished.includes(myId)

  // ── Game over ────────────────────────────────────────────
  const notFinished = playerOrder.filter((p) => !finished.includes(p))
  if (playerOrder.length > 1 && notFinished.length <= 1) {
    const ranking = [...finished, ...notFinished]
    const scores = ranking.map((p, idx) => ({
      name: p,
      detail: idx < finished.length ? `#${idx + 1}` : `😖 ${(hands[p] ?? []).length} left`,
    }))
    return <WinnerScreen emoji="2️⃣" title={`${finished[0]} wins Big Two!`} scores={scores} />
  }

  const selectedCards = myHand.filter((c) => selected.includes(c.id))
  const potentialCombo = selectedCards.length > 0 ? identifyCombo(selectedCards) : null
  const legal = selectedCards.length > 0 && isLegalPlay(selectedCards, trickType, mustStartWith3D)

  // Smart highlights: with nothing tapped, light up the combos on offer; once
  // a card is tapped, light up only the cards that can still complete it.
  const selectableIds = selectableCardIds(plays, selected)
  const hintIds = highlightHintIds(plays, trickType, mustStartWith3D)

  const toggleSelect = (card) => {
    setSelected((prev) => {
      if (prev.includes(card.id)) return prev.filter((x) => x !== card.id)
      if (prev.length > 0 && !selectableIds.has(card.id)) return [card.id] // doesn't fit → start again with this card
      if (prev.length >= 5) return prev
      return [...prev, card.id]
    })
  }

  const playSelected = () => {
    if (!legal) return
    play({ id: myId, cardIds: selected })
    setSelected([])
  }

  let playLabel = 'Select cards to play'
  if (selectedCards.length > 0) {
    if (!potentialCombo) playLabel = 'Not a valid hand'
    else if (!legal) playLabel = trickType ? "Can't beat that" : 'Must include the 3♦'
    else playLabel = `Play ${describeCombo(potentialCombo, selectedCards)} ▶`
  }

  return (
    <GameTable isMyTurn={isMyTurn} currentTurn={currentTurn} emoji="2️⃣">
      <div className="table-top">
        <div className="opponents">
          {others.map((p) => (
            <Opponent
              key={p}
              name={p}
              sub={finished.includes(p)
                ? `finished — #${finished.indexOf(p) + 1} ✅`
                : `${nCards((hands[p] ?? []).length)}${bots[p] && currentTurn === p ? ' · 🤔' : ''}`}
            >
              <CardFan count={(hands[p] ?? []).length} />
            </Opponent>
          ))}
        </div>
      </div>

      <div className="table-center">
        <div className="whist-trick" data-spot="pile">
          {currentTrick.length === 0
            ? <span className="trick-empty">{isMyTurn ? '👑 Your lead — play anything' : `👑 ${currentTurn} leads…`}</span>
            : (
              <div key={currentTrick.map((c) => c.id).join()} className="whist-play card-land">
                <div className="shed-stack-row">
                  {currentTrick.map((c) => <CardFace key={c.id} label={c.label} red={c.red} />)}
                </div>
                <span className="whist-play-name">{leader} played {trickType ? describeCombo(trickType, currentTrick) : ''}</span>
              </div>
            )}
        </div>

        {turnIsStuck && <AutoPassNotice who={currentTurn} myId={myId} reason="can't beat that" />}
        {isMyTurn && !iAmFinished && !turnIsStuck && (
          <div className="action-buttons">
            {selectedCards.length > 0 && (
              <button className="big-btn create-btn" disabled={!legal} onClick={playSelected}>{playLabel}</button>
            )}
            {trickType && (
              <button className="action-btn sort-btn" onClick={() => pass({ id: myId })}>Pass</button>
            )}
            {selectedCards.length === 0 && !trickType && (
              <span className="hand-hint">{mustStartWith3D ? 'Your first play must include the 3♦' : 'Tap cards to build a play'}</span>
            )}
          </div>
        )}
      </div>

      <Hand
        cards={myHand}
        onCardClick={isMyTurn ? toggleSelect : undefined}
        isPicked={(card) => selected.includes(card.id)}
        isHighlighted={(card) => {
          if (!isMyTurn || selected.includes(card.id)) return false
          return selected.length === 0 ? hintIds.has(card.id) : selectableIds.has(card.id)
        }}
        showSort
        sortWith={sortForBigTwo}
        hint={isMyTurn ? 'Tap cards, then Play\u00a0▶' : undefined}
      />
    </GameTable>
  )
}
