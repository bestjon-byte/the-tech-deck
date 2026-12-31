import { useMove } from '../../engine/moves'
import { useState, useEffect } from 'react'
import { useStorage } from '../../liveblocks.config'
import { seatsAfter } from '../../engine/turns'
import { useAutoPass } from '../../engine/autoPass'
import { rankOf, sortByValue } from '../../lib/cards'
import GameTable, { Dealing } from '../../components/GameTable'
import AutoPassNotice from '../../components/AutoPassNotice'
import CardFace from '../../components/CardFace'
import CardBack from '../../components/CardBack'
import Hand from '../../components/Hand'
import WinnerScreen from '../../components/WinnerScreen'
import { Opponent } from '../../components/Opponent'
import BurnFX from '../../components/BurnFX'
import { useInCharge } from '../../engine/inCharge'
import { canPlay, canPlayAny, effectiveTop, shedVal } from './rules'
import * as rules from './rules'

const isGlass = (card) => card && rankOf(card) === '3'
const sortForShed = (cards) => sortByValue(cards, shedVal) // 2 low … Ace high

// The glass 3s sitting on top of the pile (top card last). You can see
// straight through them to the real card underneath.
function glassOnTop(pile) {
  const run = []
  for (let i = pile.length - 1; i >= 0 && isGlass(pile[i]); i--) run.unshift(pile[i])
  return run
}

// ── Shithead ───────────────────────────────────────────────
// Empty your hand, then your face-up cards, then your blind face-down cards.
// Beat the top of the pile or pick it all up. Don't be the last one holding!
export default function ShitheadBoard({ playerName }) {
  const myId = playerName
  const myHand = useStorage((root) => root.hands?.[myId] ?? [])
  const hands = useStorage((root) => root.hands)
  const shed = useStorage((root) => root.shed)
  const discard = useStorage((root) => root.discardPile ?? [])
  const deckCount = useStorage((root) => root.deck?.length ?? 0)
  const currentTurn = useStorage((root) => root.currentTurn ?? '')
  const playerOrder = useStorage((root) => root.playerOrder ?? [])
  const lastActionId = useStorage((root) => root.lastAction?.id ?? 0)

  const [selectedHandId, setSelectedHandId] = useState(null) // swap phase: hand card to swap up
  const [selected, setSelected] = useState([]) // play phase: same-rank cards to play together

  const swap = useMove(rules.swap)
  const setReady = useMove(rules.setReady)
  const startPlay = useMove(rules.startPlay)
  const play = useMove(rules.play)
  const pickUp = useMove(rules.pickUp)
  const autoPickUp = useMove(rules.autoPickUp)
  const isReady = (p) => !!(shed && shed[`ready:${p}`])
  const everyoneReady = playerOrder.length > 0 && playerOrder.every(isReady)

  // The first player kicks off play once everyone has readied up — or, if
  // they're offline, the next online player does.
  const iStartPlay = useInCharge(myId, playerOrder[0], playerOrder)
  useEffect(() => {
    if (shed?.phase === 'swap' && everyoneReady && iStartPlay) startPlay()
  }, [shed?.phase, everyoneReady, iStartPlay, startPlay])

  // Is the current player stuck (nothing can beat the pile)? Every phone can
  // tell, because everyone's cards are in shared storage.
  const turnHand = hands?.[currentTurn] ?? []
  const turnFaceUp = shed?.[`fu:${currentTurn}`] ?? []
  const turnLayer = rules.layerOf(turnHand, turnFaceUp)
  const pileTop = effectiveTop(discard)
  const turnIsStuck = shed?.phase === 'play' && discard.length > 0 && turnLayer !== 'faceDown' &&
    !(shed.finished ?? []).includes(currentTurn) &&
    !canPlayAny(turnLayer === 'hand' ? turnHand : turnFaceUp, pileTop)
  useAutoPass({ myId, currentTurn, order: playerOrder, stuck: turnIsStuck, act: autoPickUp, watch: lastActionId })

  if (!shed || !hands || !shed.phase) {
    return <Dealing />
  }

  const { phase, faceDown = {}, finished = [], burned = 0 } = shed
  const faceUpOf = (p) => shed[`fu:${p}`] ?? []
  const outWith = (p) => (shed[`outWith:${p}`] ?? []).map((c) => c.label).join(' ') // the card(s) they finished on
  const myFaceUp = faceUpOf(myId)
  const myFaceDown = faceDown[myId] ?? []
  const others = seatsAfter(playerOrder, myId)
  const top = discard.length ? discard[discard.length - 1] : null // actual top (may be a glass 3)
  const beatTop = effectiveTop(discard) // the card you must actually beat
  const glass = glassOnTop(discard).slice(-3) // up to 3 glass 3s drawn over it
  const isMyTurn = currentTurn === myId && phase === 'play'

  // ── Swap phase ───────────────────────────────────────────
  if (phase === 'swap') {
    const iAmReady = isReady(myId)
    return (
      <GameTable isMyTurn={!iAmReady} text={iAmReady ? '⏳ Waiting for everyone to be ready…' : '🔀 Swap cards, then ready up'}>
        <div className="table-center">
          <div className="ask-step">Your face-up cards</div>
          <p className="ask-hint">Swap your best cards up here — you'll play them later</p>
          <div className="shed-stack-row">
            {myFaceUp.map((c) => (
              <CardFace
                key={c.id}
                label={c.label}
                red={c.red}
                onClick={iAmReady || selectedHandId == null ? undefined : () => { swap({ id: myId, handId: selectedHandId, fuId: c.id }); setSelectedHandId(null) }}
                highlight={!iAmReady && selectedHandId != null}
              />
            ))}
          </div>
          {!iAmReady && <p className="ask-empty-msg">{selectedHandId == null ? '👇 Tap a card in your hand, then one of these to swap' : '👆 Now tap a face-up card to swap'}</p>}
          <div className="action-buttons">
            {iAmReady
              ? <p className="ask-empty-msg">Ready! Waiting for {others.filter((p) => !isReady(p)).join(', ') || 'others'}…</p>
              : <button className="big-btn create-btn" onClick={() => setReady({ id: myId })}>I'm ready ✓</button>}
          </div>
          <div className="whist-standings">
            {playerOrder.map((p) => (
              <span key={p} className={`whist-chip ${isReady(p) ? '' : 'out'}`}>{p} {isReady(p) ? '✓' : '…'}</span>
            ))}
          </div>
        </div>
        <Hand
          cards={myHand}
          onCardClick={iAmReady ? undefined : (card) => setSelectedHandId(card.id === selectedHandId ? null : card.id)}
          isHighlighted={(card) => card.id === selectedHandId}
          showSort={false}
          hint={iAmReady ? undefined : 'Your hand'}
        />
      </GameTable>
    )
  }

  // ── Game over ────────────────────────────────────────────
  const notFinished = playerOrder.filter((p) => !finished.includes(p))
  if (playerOrder.length > 1 && notFinished.length <= 1) {
    const ranking = [...finished, ...notFinished]
    const scores = ranking.map((p, idx) => ({
      name: p,
      detail: idx < finished.length ? `#${idx + 1} — out${outWith(p) ? ` with ${outWith(p)}` : ''}` : 'Shithead!',
      medal: idx < finished.length ? undefined : '💩',
    }))
    return <WinnerScreen emoji="💩" rain="💩" title={notFinished[0] ? `${notFinished[0]} is the Shithead!` : 'Game over!'} scores={scores} />
  }

  // Which layer am I playing from, and can I beat the pile?
  const myLayer = myHand.length > 0 ? 'hand' : (myFaceUp.length > 0 ? 'faceUp' : 'faceDown')
  const activeCards = myLayer === 'hand' ? myHand : (myLayer === 'faceUp' ? myFaceUp : myFaceDown)
  const canBeat = myLayer === 'faceDown' ? true : canPlayAny(activeCards, beatTop)
  const iAmFinished = finished.includes(myId)

  // Multi-select: keep only still-valid ids (cards still in my active layer
  // that can still beat the pile).
  const validSelected = selected.filter((sid) => activeCards.some((c) => c.id === sid && canPlay(c, beatTop)))
  const selectedRank = validSelected.length ? rankOf(activeCards.find((c) => c.id === validSelected[0])) : null
  // Tap a playable card to add/remove it; selecting a different rank starts over.
  const toggleSelect = (card) => {
    if (!canPlay(card, beatTop)) return
    setSelected((prev) => {
      if (prev.includes(card.id)) return prev.filter((x) => x !== card.id)
      if (selectedRank && rankOf(card) !== selectedRank) return [card.id]
      return [...prev, card.id]
    })
  }
  const playSelected = () => {
    if (validSelected.length === 0) return
    play({ id: myId, source: myLayer, keys: validSelected })
    setSelected([])
  }

  return (
    <GameTable className="shed-board" isMyTurn={isMyTurn} currentTurn={currentTurn} emoji="💩">
      <BurnFX burn={shed.lastBurn} />

      <div className="table-top">
        <div className="opponents">
          {others.map((p) => (
            <Opponent
              key={p}
              name={p}
              sub={finished.includes(p) ? `out with ${outWith(p) || '…'} ✅` : `${(hands[p] ?? []).length} in hand · ${(faceDown[p] ?? []).length} down`}
            >
              <div className="shed-opp-cards">
                {faceUpOf(p).map((c) => <CardFace key={c.id} label={c.label} red={c.red} glass={isGlass(c)} />)}
                {faceUpOf(p).length === 0 && (faceDown[p] ?? []).map((_, i) => <CardBack key={i} />)}
              </div>
            </Opponent>
          ))}
        </div>
      </div>

      <div className="table-center">
        <div className="shed-piles">
          <div className="pile-col">
            {deckCount > 0 ? <CardBack className="draw-pile-card" /> : <div className="empty-pile discard-empty">Empty</div>}
            <span className="pile-label">Draw · {deckCount}</span>
          </div>
          <div className="pile-col" data-spot="pile">
            {!top ? (
              <div className="empty-pile discard-empty">Pile</div>
            ) : isGlass(top) ? (
              <div className="shed-glass-stack" style={{ '--n': glass.length }}>
                {beatTop ? <CardFace label={beatTop.label} red={beatTop.red} /> : <div className="empty-pile discard-empty">Beat anything</div>}
                {glass.map((c, i) => (
                  <div key={c.id} className={`glass-pane${c.id === top.id ? ' card-land' : ''}`} style={{ '--i': i + 1 }}>
                    <CardFace label={c.label} red={c.red} glass />
                  </div>
                ))}
              </div>
            ) : (
              <div key={top.id} className="card-land"><CardFace label={top.label} red={top.red} /></div>
            )}
            <span className="pile-label">Pile{discard.length > 0 ? ` · ${discard.length}` : ''}</span>
          </div>
          {burned > 0 && (
            <div className="pile-col">
              <div className="empty-pile discard-empty">🔥 {burned}</div>
              <span className="pile-label">Burned</span>
            </div>
          )}
        </div>

        {isMyTurn && !iAmFinished && (
          <div className="action-buttons">
            {myLayer === 'faceDown' && <span className="hand-hint">Flip a blind card below 👇</span>}
            {myLayer !== 'faceDown' && validSelected.length > 0 && (
              <button className="big-btn create-btn" onClick={playSelected}>
                Play {validSelected.length > 1 ? `${validSelected.length}× ${selectedRank}` : selectedRank} ▶
              </button>
            )}
            {discard.length > 0 && canBeat && (
              <button className="action-btn sort-btn" onClick={() => { pickUp({ id: myId }); setSelected([]) }}>Pick up pile</button>
            )}
          </div>
        )}
        {iAmFinished && <p className="ask-empty-msg">🎉 You went out with <b>{outWith(myId) || '…'}</b> — you're safe!</p>}
        {turnIsStuck && <AutoPassNotice who={currentTurn} myId={myId} reason="can't beat the pile" action="picking it up" />}

        {/* My face-down (blind) cards, each with its face-up card lying on top
            of it like on a real table (half the height of two separate rows) */}
        <div className="shed-mine">
          {Array.from({ length: Math.max(myFaceDown.length, myFaceUp.length) }, (_, i) => {
            const c = myFaceUp[i]
            return (
              <div key={i} className="shed-pair">
                {i < myFaceDown.length && (
                  <CardBack
                    className={isMyTurn && myLayer === 'faceDown' ? 'pick-card' : ''}
                    onClick={isMyTurn && myLayer === 'faceDown' ? () => play({ id: myId, source: 'faceDown', keys: [i] }) : undefined}
                  />
                )}
                {c && (
                  <CardFace
                    label={c.label}
                    red={c.red}
                    glass={isGlass(c)}
                    highlight={isMyTurn && myLayer === 'faceUp' && canPlay(c, beatTop)}
                    picked={validSelected.includes(c.id)}
                    onClick={isMyTurn && myLayer === 'faceUp' && canPlay(c, beatTop) ? () => toggleSelect(c) : undefined}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>

      <Hand
        cards={myHand}
        onCardClick={isMyTurn && myLayer === 'hand' ? (card) => { if (canPlay(card, beatTop)) toggleSelect(card) } : undefined}
        isHighlighted={(card) => isMyTurn && myLayer === 'hand' && canPlay(card, beatTop) && !validSelected.includes(card.id)}
        isPicked={(card) => validSelected.includes(card.id)}
        isGlass={isGlass}
        showSort
        sortWith={sortForShed}
        hint={isMyTurn && myLayer === 'hand' && canBeat ? 'Tap matching cards, then Play\u00a0▶' : undefined}
      />
    </GameTable>
  )
}
