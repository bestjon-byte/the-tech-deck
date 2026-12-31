import { rankOf, suitOf, buildShuffledDeck } from '../../lib/cards'
import { beginTurns, advanceTurnWhile, readPlayerOrder } from '../../engine/turns'
import { clearAnnouncements, announce } from '../../engine/announce'

// ── Big Two (a.k.a. Big 2 / Deuces) ───────────────────────────
// A climbing game: empty your hand first to win. Ranks run 3 (lowest) up to
// King, Ace, then 2 (highest) — suits break ties: ♦ < ♣ < ♥ < ♠. Whoever holds
// the 3♦ leads first and must play it. Each play must be a single, a pair, a
// triple, or a 5-card poker hand (straight/flush/full house/quad/straight
// flush) — and must beat the last play of the SAME size, or you pass. When
// everyone else passes, the table clears and you lead again with anything.

const RANK_ORDER = { '3': 0, '4': 1, '5': 2, '6': 3, '7': 4, '8': 5, '9': 6, '10': 7, 'J': 8, 'Q': 9, 'K': 10, 'A': 11, '2': 12 }
const SUIT_ORDER = { '♦': 0, '♣': 1, '♥': 2, '♠': 3 }
const RANK_NAME = { '2': 'Twos', '3': 'Threes', '4': 'Fours', '5': 'Fives', '6': 'Sixes', '7': 'Sevens', '8': 'Eights', '9': 'Nines', '10': 'Tens', 'J': 'Jacks', 'Q': 'Queens', 'K': 'Kings', 'A': 'Aces' }

export function cardRank(card) { return RANK_ORDER[rankOf(card)] }
export function cardSuit(card) { return SUIT_ORDER[suitOf(card)] }

// Compare two cards for who "wins" — higher rank first, suit breaks ties.
function compareCards(a, b) {
  if (cardRank(a) !== cardRank(b)) return cardRank(a) - cardRank(b)
  return cardSuit(a) - cardSuit(b)
}

// Sort low → high in Big Two's own order (not the generic A-first deck order).
export function sortForBigTwo(cards) {
  return [...cards].sort(compareCards)
}

function rankCounts(cards) {
  const counts = {}
  for (const c of cards) counts[rankOf(c)] = (counts[rankOf(c)] ?? 0) + 1
  return counts
}

// 5-card hand types, worst to best — a higher tier always beats a lower one
// regardless of rank (e.g. any flush beats any straight).
const TIER = { straight: 0, flush: 1, fullhouse: 2, quad: 3, straightflush: 4 }

function identifyFiveCardHand(cards) {
  const sorted = sortForBigTwo(cards)
  const ranks = sorted.map(cardRank)
  const suits = sorted.map(cardSuit)
  const isFlush = suits.every((s) => s === suits[0])
  const isStraight = new Set(ranks).size === 5 && ranks[4] - ranks[0] === 4 // J-Q-K-A-2 is the top straight
  const counts = rankCounts(cards)
  const groups = Object.values(counts).sort((a, b) => b - a)
  const rankWithCount = (n) => RANK_ORDER[Object.keys(counts).find((k) => counts[k] === n)]
  const top = sorted[4] // highest card, used to compare straights/flushes

  if (isFlush && isStraight) return { type: 'straightflush', size: 5, key: TIER.straightflush * 100 + cardRank(top) * 4 + cardSuit(top) }
  if (groups[0] === 4) return { type: 'quad', size: 5, key: TIER.quad * 100 + rankWithCount(4) }
  if (groups[0] === 3 && groups[1] === 2) return { type: 'fullhouse', size: 5, key: TIER.fullhouse * 100 + rankWithCount(3) }
  if (isFlush) return { type: 'flush', size: 5, key: TIER.flush * 100 + cardRank(top) * 4 + cardSuit(top) }
  if (isStraight) return { type: 'straight', size: 5, key: TIER.straight * 100 + cardRank(top) * 4 + cardSuit(top) }
  return null
}

// Work out what kind of Big Two combo a set of selected cards forms. Returns
// null if it isn't a legal shape at all (e.g. 4 cards, or mismatched ranks).
export function identifyCombo(cards) {
  const n = cards.length
  if (n === 1) return { type: 'single', size: 1, key: cardRank(cards[0]) * 4 + cardSuit(cards[0]) }
  if (n === 2) {
    if (cardRank(cards[0]) !== cardRank(cards[1])) return null
    return { type: 'pair', size: 2, key: cardRank(cards[0]) * 4 + Math.max(cardSuit(cards[0]), cardSuit(cards[1])) }
  }
  if (n === 3) {
    if (cards.every((c) => cardRank(c) === cardRank(cards[0]))) return { type: 'triple', size: 3, key: cardRank(cards[0]) }
    return null
  }
  if (n === 5) return identifyFiveCardHand(cards)
  return null
}

// Does combo `a` beat the currently-live combo `b`? Both must already be
// identified (non-null) and the same size.
export function comboBeats(a, b) {
  if (a.size !== b.size) return false
  if (a.size === 5 && a.type !== b.type) return TIER[a.type] > TIER[b.type]
  if (a.size !== 5 && a.type !== b.type) return false
  return a.key > b.key
}

// Is this selection a legal play right now? `trickType` is the live combo to
// beat (null if the table is clear and this player is leading).
export function isLegalPlay(cards, trickType, mustStartWith3D) {
  const combo = identifyCombo(cards)
  if (!combo) return false
  if (mustStartWith3D && !cards.some((c) => rankOf(c) === '3' && suitOf(c) === '♦')) return false
  if (!trickType) return true
  return combo.size === trickType.size && comboBeats(combo, trickType)
}

// All k-card subsets of `arr` (order-preserving), used to search a hand for
// legal combos without caring which exact cards fill in a straight/flush.
function combinations(arr, k) {
  if (k === 0) return [[]]
  if (k > arr.length) return []
  const result = []
  const combo = new Array(k)
  const n = arr.length
  function backtrack(start, depth) {
    if (depth === k) { result.push(combo.slice()); return }
    for (let i = start; i <= n - (k - depth); i++) {
      combo[depth] = arr[i]
      backtrack(i + 1, depth + 1)
    }
  }
  backtrack(0, 0)
  return result
}

// Every legal play in `hand` right now, as arrays of cards. Leading: any
// single, pair, triple or 5-card hand. Following: only same-size combos that
// beat `trickType`. The smart highlights below are built from this list —
// and it's everything an AI player needs to choose its move.
export function legalPlays(hand, trickType, mustStartWith3D) {
  const sizes = trickType ? [trickType.size] : [1, 2, 3, 5]
  const plays = []
  for (const size of sizes) {
    for (const combo of combinations(hand, size)) {
      if (isLegalPlay(combo, trickType, mustStartWith3D)) plays.push(combo)
    }
  }
  return plays
}

// Which cards could still join the cards already tapped (`selectedIds`) and
// end up a legal play? A half-built straight only lights up the ranks that
// would complete (and beat) it.
export function selectableCardIds(plays, selectedIds = []) {
  const ids = new Set()
  for (const play of plays) {
    if (selectedIds.every((id) => play.some((c) => c.id === id))) play.forEach((c) => ids.add(c.id))
  }
  return ids
}

// The hint shown before anything is tapped. Skips lone singles when leading
// (any card can be led solo, so lighting them all says nothing) but points
// out pairs/triples/5-card hands on offer — plus the forced 3♦ opener, since
// every play has to include it then.
export function highlightHintIds(plays, trickType, mustStartWith3D) {
  const ids = new Set()
  for (const play of plays) {
    if (trickType || mustStartWith3D || play.length > 1) play.forEach((c) => ids.add(c.id))
  }
  return ids
}

// A friendly description of a combo, for action messages and the Play button.
export function describeCombo(combo, cards) {
  const r = (c) => rankOf(c)
  switch (combo.type) {
    case 'single': return cards[0].label
    case 'pair': return `a pair of ${RANK_NAME[r(cards[0])]}`
    case 'triple': return `three ${RANK_NAME[r(cards[0])]}`
    case 'straight': return `a straight (${sortForBigTwo(cards).map(r).join('-')})`
    case 'flush': return `a flush (${suitOf(cards[0])})`
    case 'fullhouse': {
      const counts = rankCounts(cards)
      const tripleRank = Object.keys(counts).find((k) => counts[k] === 3)
      const pairRank = Object.keys(counts).find((k) => counts[k] === 2)
      return `a full house (${RANK_NAME[tripleRank]} full of ${RANK_NAME[pairRank]})`
    }
    case 'quad': {
      const counts = rankCounts(cards)
      const quadRank = Object.keys(counts).find((k) => counts[k] === 4)
      return `FOUR ${RANK_NAME[quadRank]} 💣`
    }
    case 'straightflush': return `a straight flush (${sortForBigTwo(cards).map(r).join('-')}) 💣💣`
    default: return `${cards.length} cards`
  }
}

// Whoever holds the 3♦ leads first (the classic Big Two opening rule).
// Returns null if nobody was actually dealt it.
function findThreeDiamondHolder(storage, playerIds) {
  const hands = storage.get('hands')
  for (const p of playerIds) {
    if ((hands.get(p) ?? []).some((c) => rankOf(c) === '3' && suitOf(c) === '♦')) return p
  }
  return null
}

// How many cards each player gets. The classic game is 4 players at 13 each;
// 2 and 3 players both get 17 so hands feel the same size either way. Any
// player count that doesn't divide evenly just leaves a few cards undealt.
function handSizeFor(n) {
  if (n === 4) return 13
  if (n === 2 || n === 3) return 17
  return Math.floor(52 / n) || 52
}

// Deal each player a fixed-size hand and set up the table for a fresh round.
// Whatever's left over after dealing sits out of play for the round (kept in
// the shared deck pile, though Big Two never draws from it).
export function setupBigTwo({ storage, playerIds }) {
  let deck = buildShuffledDeck()
  // 3 players can't split 52 evenly at 17 each (51 needed) — set aside the
  // 3♦ itself, the single lowest card in the deck, so the leftover card is
  // always the same one instead of a random one each round.
  if (playerIds.length === 3) {
    deck = deck.filter((c) => !(rankOf(c) === '3' && suitOf(c) === '♦'))
  }
  const size = handSizeFor(playerIds.length)
  const hands = storage.get('hands')
  playerIds.forEach((id, i) => {
    hands.set(String(id), sortForBigTwo(deck.slice(i * size, (i + 1) * size)))
  })
  const leftover = deck.slice(playerIds.length * size)
  const deckList = storage.get('deck')
  leftover.forEach((c) => deckList.push(c))

  beginTurns(storage, playerIds)
  const holder = findThreeDiamondHolder(storage, playerIds)
  const starter = holder ?? playerIds[0] ?? ''
  storage.set('currentTurn', starter)

  const bt = storage.get('bigTwo')
  bt.set('currentTrick', [])
  bt.set('trickType', null)
  bt.set('leader', '')
  bt.set('passCount', 0)
  bt.set('finished', [])
  // If nobody was actually dealt the 3♦ (it sat out for 3 players, or the
  // 2-player deal missed it), nobody could ever satisfy "must include the
  // 3♦" — so skip that opening restriction instead of softlocking the game.
  bt.set('mustStartWith3D', holder !== null)

  clearAnnouncements(storage, holder ? `${starter} holds the 3♦ and leads first` : `${starter} leads first`)
}

// The big plays get a big moment.
const COMBO_SLAM = {
  straight: { title: 'STRAIGHT!', emoji: '📏', tone: 'blue' },
  flush: { title: 'FLUSH!', emoji: '🌊', tone: 'blue' },
  fullhouse: { title: 'FULL HOUSE!', emoji: '🏠', tone: 'gold' },
  quad: { title: 'FOUR OF A KIND!', emoji: '💣', tone: 'fire', shake: true },
  straightflush: { title: 'STRAIGHT FLUSH!!!', emoji: '💣💣', tone: 'rainbow', shake: true, big: true },
}

export function playFx(id, combo, cards, cardsLeft, place) {
  const fx = []
  const look = COMBO_SLAM[combo.type]
  const allTwos = cards.every((c) => rankOf(c) === '2')
  if (look) fx.push({ kind: 'slam', ...look, cards, who: id, sub: `${id} played it!`, subMe: 'Boom! 💥', sound: look.shake ? 'zap' : 'slam' })
  else if (allTwos && cards.length === 1) fx.push({ kind: 'slam', tone: 'fire', title: 'BIG TWO!', emoji: '2️⃣', cards, who: id, sub: `${id} played a 2!`, subMe: 'Top card! 🔥' })
  else if (allTwos) fx.push({ kind: 'slam', tone: 'fire', title: 'DOUBLE TWOS!', emoji: '😱', cards, shake: true, who: id, sub: `${id} played ${cards.length} twos!` })
  if (cardsLeft === 0) {
    fx.push({ kind: 'slam', tone: 'green', emoji: place === 1 ? '🏆' : '🎉', title: place === 1 ? 'WINNER!' : "I'M OUT!", confetti: true, sound: 'fanfare', who: id, sub: `${id} finished #${place}`, subMe: `You finished #${place}!` })
  } else if (cardsLeft === 1) {
    fx.push({ kind: 'bubble', at: id, text: '☝️ Last card!' })
  }
  return fx.length ? fx : null
}

// Play cards / pass — plain functions so a human tap and a bot's move follow
// exactly the same rules. Both refuse unless it's `id`'s turn.
export function doPlay(storage, { id, cardIds }) {
  const bt = storage.get('bigTwo')
  if (storage.get('currentTurn') !== id) return
  const handsObj = storage.get('hands')
  const hand = handsObj.get(id) ?? []
  const cards = cardIds.map((cid) => hand.find((c) => c.id === cid)).filter(Boolean)
  if (cards.length !== cardIds.length) return
  const trickType = bt.get('trickType')
  const mustStart = bt.get('mustStartWith3D')
  if (!isLegalPlay(cards, trickType, mustStart)) return
  const combo = identifyCombo(cards)

  const playedIds = new Set(cardIds)
  const newHand = hand.filter((c) => !playedIds.has(c.id))
  handsObj.set(id, newHand)
  bt.set('currentTrick', cards)
  bt.set('trickType', combo)
  bt.set('leader', id)
  bt.set('passCount', 0)
  if (mustStart) bt.set('mustStartWith3D', false)

  const finishedList = bt.get('finished') ?? []
  if (newHand.length === 0 && !finishedList.includes(id)) {
    bt.set('finished', [...finishedList, id])
    // 💰 First out? Remember what everyone's stuck with — that's what they pay for.
    if (finishedList.length === 0) {
      const left = {}
      for (const p of readPlayerOrder(storage)) {
        const h = p === id ? [] : (handsObj.get(p) ?? [])
        left[p] = { n: h.length, twos: h.filter((c) => rankOf(c) === '2').length }
      }
      bt.set('leftAtWin', left)
    }
  }

  const finishedNow = bt.get('finished') ?? []
  announce(storage, `${id} played ${describeCombo(combo, cards)}`, playFx(id, combo, cards, newHand.length, finishedNow.indexOf(id) + 1))

  advanceTurnWhile(storage, id, (p) => finishedNow.includes(p))
}

export function doPass(storage, { id }) {
  const bt = storage.get('bigTwo')
  if (storage.get('currentTurn') !== id) return
  if (!bt.get('trickType')) return // can't pass while leading — you must play
  const finished = bt.get('finished') ?? []
  const leader = bt.get('leader')
  const order = readPlayerOrder(storage)
  const activeOthers = order.filter((p) => p !== leader && !finished.includes(p)).length
  const newPassCount = (bt.get('passCount') ?? 0) + 1

  if (newPassCount >= activeOthers) {
    announce(storage, `${id} passed — ${leader} leads again`, [
      { kind: 'bubble', at: id, text: '😶 Pass' },
      { kind: 'bubble', at: leader, text: '👑 My lead!', sound: null },
    ])
    bt.set('currentTrick', [])
    bt.set('trickType', null)
    bt.set('leader', '')
    bt.set('passCount', 0)
  } else {
    announce(storage, `${id} passed`, { kind: 'bubble', at: id, text: '😶 Pass' })
    bt.set('passCount', newPassCount)
  }
  advanceTurnWhile(storage, id, (p) => finished.includes(p))
}

// ⏭ Can't beat what's on the table? Pass by itself after a countdown.
// (Bots decide for themselves, and you can never pass when leading.)
export function autoPass(storage, id) {
  if (storage.get('currentTurn') !== id) return
  const bt = storage.get('bigTwo')
  const trick = bt.get('trickType')
  if (!trick) return
  if (legalPlays(storage.get('hands').get(id) ?? [], trick, bt.get('mustStartWith3D')).length > 0) return
  doPass(storage, { id })
}
