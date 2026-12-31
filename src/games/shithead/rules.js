import { rankOf, buildShuffledDeck, nCards } from '../../lib/cards'
import { beginTurns, advanceTurnWhile } from '../../engine/turns'
import { clearAnnouncements, announce } from '../../engine/announce'

// ── Shithead ───────────────────────────────────────────────
// A "beating" game: get rid of all your cards (hand, then your 3 face-up, then
// your 3 face-down blind cards). You must play a card equal to or higher than
// the top of the pile — or pick the whole pile up. Magic cards keep it spicy:
//   2  — resets the pile (play on anything, anything plays next)
//   10 — burns the pile out of the game; play again
//   7  — the next player must play a 7 or LOWER (another 7 is allowed)
//   four of the same rank in a row also burns the pile.
// The last player still holding cards is the Shithead!

// Card power: 4 is the floor, Ace is the ceiling. 2, 3 and 10 are magic
// (handled specially), but still get a value for completeness.
const SHED_ORDER = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 }
export function shedVal(card) { return SHED_ORDER[rankOf(card)] }

// The card you actually have to beat. A 3 is a "glass" card — invisible — so
// you see straight through any 3s on top to the first solid card beneath.
// Returns null if the pile is empty (or only 3s).
export function effectiveTop(pile) {
  if (!pile) return null
  for (let i = pile.length - 1; i >= 0; i--) {
    if (rankOf(pile[i]) !== '3') return pile[i]
  }
  return null
}

// Can `card` be legally played, given the effective top card (3s seen through;
// null if the pile is empty)?
export function canPlay(card, top) {
  const r = rankOf(card)
  if (r === '2' || r === '3') return true // 2 resets, 3 is glass — always playable
  if (r === '10') return !(top && rankOf(top) === '7') // 10 burns anything except a 7
  if (!top) return true
  const tr = rankOf(top)
  if (tr === '2') return true // anything goes on a 2
  if (tr === '7') return shedVal(card) <= 7 // must go 7 or lower (a 7 on a 7 is fine — Pagat's rule)
  return shedVal(card) >= shedVal(top)
}

export function canPlayAny(cards, top) {
  return (cards || []).some((c) => canPlay(c, top))
}

// How many cards on top of the pile share the top card's rank (used to spot a
// four-of-a-kind, which burns the pile).
export function topRankRun(pile) {
  if (!pile || pile.length === 0) return 0
  const r = rankOf(pile[pile.length - 1])
  let n = 0
  for (let i = pile.length - 1; i >= 0; i--) {
    if (rankOf(pile[i]) === r) n++
    else break
  }
  return n
}

// Read the discard (the live pile) out as a plain array, top card last.
export function readPile(storage) {
  const discard = storage.get('discardPile')
  const arr = []
  for (let i = 0; i < discard.length; i++) arr.push(discard.get(i))
  return arr
}

// Deal everyone 3 face-down (blind), 3 face-up (on top of them), and 3 in hand.
// The rest is the draw pile. Players then get to swap hand/face-up cards before
// play begins, so the game starts in the 'swap' phase.
//
// That's 9 cards each, so one pack only stretches to 5 players (6 would need 54
// cards: the last player got ONE card!). Every extra 5 players adds a pack.
export const packsFor = (players) => Math.max(1, Math.ceil(players / 5))
export function setupShithead({ storage, playerIds }) {
  const deck = buildShuffledDeck(packsFor(playerIds.length))
  const hands = storage.get('hands')
  const faceUp = {}
  const faceDown = {}
  let i = 0
  for (const p of playerIds) {
    faceDown[p] = deck.slice(i, i + 3); i += 3
    faceUp[p] = deck.slice(i, i + 3); i += 3
    hands.set(p, deck.slice(i, i + 3)); i += 3
  }
  const deckList = storage.get('deck')
  deck.slice(i).forEach((c) => deckList.push(c))

  beginTurns(storage, playerIds)
  const shed = storage.get('shed')
  for (const k of [...shed.keys()]) if (k.startsWith('outWith:')) shed.delete(k) // last game's winning cards
  shed.set('phase', 'swap')
  shed.set('faceDown', faceDown) // only ever changed on a player's own turn
  shed.set('finished', [])
  shed.set('burned', 0)
  // Face-up cards and readiness are tracked as one key per player (`fu:Name`,
  // `ready:Name`) so simultaneous swaps/ready-ups in the swap phase — when every
  // player acts at once — can't clobber each other.
  for (const p of playerIds) {
    shed.set(`fu:${p}`, faceUp[p])
    shed.set(`ready:${p}`, false)
  }
  storage.set('currentTurn', '') // chosen once everyone's ready

  clearAnnouncements(storage)
}

// Whoever holds the lowest ordinary card starts (a 3 if anyone has one, else a
// 4, …). Magic 2s and 10s don't count as a starting card.
export function findStarter(storage, playerIds) {
  const hands = storage.get('hands')
  let best = null
  for (const p of playerIds) {
    for (const c of (hands.get(p) ?? [])) {
      const r = rankOf(c)
      if (r === '2' || r === '10') continue
      const v = shedVal(c)
      if (best === null || v < best.v) best = { p, v }
    }
  }
  return best ? best.p : (playerIds[0] ?? '')
}

// Which cards is this player playing from right now: hand, then face-up, then
// the blind face-down ones.
export function layerOf(hand, faceUp) {
  return hand.length > 0 ? 'hand' : (faceUp.length > 0 ? 'faceUp' : 'faceDown')
}

// Pick up the whole pile (used by the button AND by auto pick-up).
export function doPickUp(storage, id, why = '') {
  const sh = storage.get('shed')
  const discardList = storage.get('discardPile')
  const pile = readPile(storage)
  if (pile.length === 0) return
  const handsObj = storage.get('hands')
  while (discardList.length > 0) discardList.delete(0)
  handsObj.set(id, [...(handsObj.get(id) ?? []), ...pile])
  announce(storage, `😤 ${id} ${why}picked up ${nCards(pile.length)}`, [
    { kind: 'slam', tone: 'brown', emoji: '😤', title: 'PICK UP!', burst: false, sound: 'sad', who: id, sub: `${id} takes ${pile.length} card${pile.length === 1 ? '' : 's'}`, subMe: `You take ${pile.length} card${pile.length === 1 ? '' : 's'}` },
    { kind: 'fly', from: '@pile', to: id, count: pile.length, sound: null },
  ])
  advanceTurnWhile(storage, id, (p) => (sh.get('finished') ?? []).includes(p))
}

export function swap(storage, { id, handId, fuId }) {
  const sh = storage.get('shed')
  const handsObj = storage.get('hands')
  const hand = [...(handsObj.get(id) ?? [])]
  const fu = [...(sh.get(`fu:${id}`) ?? [])]
  const hi = hand.findIndex((c) => c.id === handId)
  const fi = fu.findIndex((c) => c.id === fuId)
  if (hi < 0 || fi < 0) return
  const tmp = hand[hi]; hand[hi] = fu[fi]; fu[fi] = tmp
  handsObj.set(id, hand)
  sh.set(`fu:${id}`, fu)
}

export function setReady(storage, { id }) {
  storage.get('shed').set(`ready:${id}`, true)
}

// Once everyone's ready, exactly one client (the first player) flips the game
// into play and picks the starter — avoids a race where two ready-ups collide.
export function startPlay(storage) {
  const sh = storage.get('shed')
  if (sh.get('phase') !== 'swap') return
  const list = storage.get('playerOrder')
  const ids = []
  for (let i = 0; i < list.length; i++) ids.push(list.get(i))
  if (ids.length === 0 || !ids.every((p) => sh.get(`ready:${p}`))) return
  sh.set('phase', 'play')
  storage.set('currentTurn', findStarter(storage, ids))
  announce(storage, `${storage.get('currentTurn')} has the lowest card and starts`)
}

// Play one card OR several of the SAME rank at once. `keys` is an array of
// card ids for hand/faceUp, or a single [index] for a blind face-down flip.
export function play(storage, { id, source, keys }) {
  const sh = storage.get('shed')
  if (sh.get('phase') !== 'play') return
  if (storage.get('currentTurn') !== id) return
  const handsObj = storage.get('hands')
  const discardList = storage.get('discardPile')
  const drawPile = storage.get('deck')
  const pile = readPile(storage)
  const top = effectiveTop(pile) // see through any glass 3s on top
  const hand = handsObj.get(id) ?? []
  const faceDown = { ...sh.get('faceDown') }
  const fu = sh.get(`fu:${id}`) ?? []
  const fd = faceDown[id] ?? []
  const finishedList = sh.get('finished') ?? []

  let cards
  if (source === 'hand' || source === 'faceUp') {
    if (source === 'faceUp' && (hand.length > 0 || drawPile.length > 0)) return
    const pool = source === 'hand' ? hand : fu
    cards = (keys ?? []).map((k) => pool.find((c) => c.id === k)).filter(Boolean)
    if (cards.length === 0) return
    const r0 = rankOf(cards[0])
    if (!cards.every((c) => rankOf(c) === r0)) return // multiples must match rank
    if (!canPlay(cards[0], top)) return
    const playedIds = new Set(cards.map((c) => c.id))
    if (source === 'hand') handsObj.set(id, hand.filter((c) => !playedIds.has(c.id)))
    else sh.set(`fu:${id}`, fu.filter((c) => !playedIds.has(c.id)))
  } else { // faceDown — single blind flip
    if (hand.length > 0 || fu.length > 0) return
    const idx = (keys ?? [])[0]
    const card = fd[idx]
    if (!card) return
    faceDown[id] = fd.filter((_, i) => i !== idx)
    sh.set('faceDown', faceDown)
    if (!canPlay(card, top)) {
      const taken = [...pile, card]
      while (discardList.length > 0) discardList.delete(0)
      handsObj.set(id, [...(handsObj.get(id) ?? []), ...taken])
      announce(storage, `🙈 ${id} flipped ${card.label} — couldn't play, picked up ${taken.length}`, [
        { kind: 'slam', tone: 'purple', emoji: '🙈', title: 'OOPS!', cards: [card], burst: false, sound: 'sad', who: id, sub: `${id}'s blind card can't go — picks up ${taken.length}`, subMe: `Can't play that — you pick up ${taken.length}` },
        { kind: 'fly', from: '@pile', to: id, count: taken.length, sound: null },
      ])
      advanceTurnWhile(storage, id, (p) => finishedList.includes(p))
      return
    }
    cards = [card]
  }

  cards.forEach((c) => discardList.push(c))
  if (source === 'hand') {
    while ((handsObj.get(id) ?? []).length < 3 && drawPile.length > 0) {
      const c = drawPile.get(0); drawPile.delete(0)
      handsObj.set(id, [...(handsObj.get(id) ?? []), c])
    }
  }

  const r = rankOf(cards[0])
  const after = readPile(storage)
  const burned = r === '10' || topRankRun(after) >= 4
  const label = cards.length > 1 ? `${cards.length}× ${r}` : cards[0].label
  const handLeft = (handsObj.get(id) ?? []).length
  const fuLeft = (sh.get(`fu:${id}`) ?? []).length
  const fdLeft = (sh.get('faceDown')[id] ?? []).length
  const done = handLeft === 0 && fuLeft === 0 && fdLeft === 0
  if (done && !finishedList.includes(id)) {
    sh.set('finished', [...finishedList, id])
    sh.set(`outWith:${id}`, cards) // the card(s) they went out with — shown on the winner screen
  }

  // Little effects for the magic cards; a big one for getting out.
  const fx = []
  if (!burned && r === '2') fx.push({ kind: 'bubble', at: '@pile', text: '🔄 Reset!' })
  if (!burned && r === '7') fx.push({ kind: 'bubble', at: '@pile', text: '⬇️ 7 or lower!' })
  if (!burned && r === '3') fx.push({ kind: 'bubble', at: '@pile', text: '👻 Invisible!' })
  if (done) fx.push({ kind: 'slam', tone: 'green', emoji: '🎉', title: "I'M OUT!", cards, confetti: true, sound: 'fanfare', who: id, sub: `${id} went out with ${label} — safe!`, subMe: `You went out with ${label} — safe! 🎉` })

  if (burned) {
    const count = discardList.length
    while (discardList.length > 0) discardList.delete(0)
    sh.set('burned', (sh.get('burned') ?? 0) + count)
    // Every phone watches this to play the fire animation 🔥
    sh.set('lastBurn', { at: Date.now(), by: id, count, why: r === '10' ? 'ten' : 'four', cards: after.slice(-4) })
    announce(storage, `🔥 ${id} played ${label} — pile burned, go again!`, fx.length ? fx : null)
  } else {
    announce(storage, `${id} played ${label}`, fx.length ? fx : null)
  }
  const finishedNow = sh.get('finished') ?? []
  if (burned && !finishedNow.includes(id)) {
    storage.set('currentTurn', id)
  } else {
    advanceTurnWhile(storage, id, (p) => finishedNow.includes(p))
  }
}

export function pickUp(storage, { id }) {
  if (storage.get('shed').get('phase') !== 'play') return
  if (storage.get('currentTurn') !== id) return
  doPickUp(storage, id)
}

// ⏭ Nothing in your hand (or face-up cards) can beat the pile? Then you have
// to pick it up — so after a short countdown it happens by itself.
export function autoPickUp(storage, id) {
  const sh = storage.get('shed')
  if (sh.get('phase') !== 'play') return
  if (storage.get('currentTurn') !== id) return
  const hand = storage.get('hands').get(id) ?? []
  const fu = sh.get(`fu:${id}`) ?? []
  const layer = layerOf(hand, fu)
  if (layer === 'faceDown') return // blind cards are always a gamble — you flip one
  const pile = readPile(storage)
  if (pile.length === 0 || canPlayAny(layer === 'hand' ? hand : fu, effectiveTop(pile))) return
  doPickUp(storage, id, "couldn't beat the pile and ")
}

// Who we're waiting for: before the start it's whoever isn't ready.
export function waitingFor(root) {
  if (root.shed?.phase !== 'swap') return root.currentTurn
  return root.playerOrder.find((p) => !root.shed[`ready:${p}`])
}

// 📵 A go for somebody whose phone has gone: the lowest cards that'll go, saving the
// 2s, 3s and 10s for when they're needed.
export function moveFor(storage, id) {
  const sh = storage.get('shed')
  if (sh.get('phase') === 'swap') return setReady(storage, { id })
  const hand = storage.get('hands').get(id) ?? []
  const faceUp = sh.get(`fu:${id}`) ?? []
  const source = layerOf(hand, faceUp)
  if (source === 'faceDown') return play(storage, { id, source, keys: [0] })
  const top = effectiveTop(readPile(storage))
  const cost = (c) => (['2', '3', '10'].includes(rankOf(c)) ? 20 : shedVal(c))
  const ok = (source === 'hand' ? hand : faceUp).filter((c) => canPlay(c, top)).sort((a, b) => cost(a) - cost(b))
  if (!ok.length) return autoPickUp(storage, id)
  play(storage, { id, source, keys: ok.filter((c) => rankOf(c) === rankOf(ok[0])).map((c) => c.id) })
}
