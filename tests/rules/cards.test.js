// The rules people argue about, one card game at a time.
import { describe, expect, test } from 'vitest'
import { LiveObject } from '../../src/liveblocks.config'
import { buildShuffledDeck, rankOf } from '../../src/lib/cards'
import * as freeplay from '../../src/games/freeplay/rules'
import * as gofish from '../../src/games/gofish/rules'
import * as crazy8s from '../../src/games/crazy8s/rules'
import * as blackjack from '../../src/games/blackjack/rules'
import * as snap from '../../src/games/snap/rules'
import * as oldmaid from '../../src/games/oldmaid/rules'
import * as sevens from '../../src/games/sevens/rules'
import * as knockout from '../../src/games/knockout/rules'
import * as shithead from '../../src/games/shithead/rules'
import * as bigtwo from '../../src/games/bigtwo/rules'
import { card, cards, find, hand, labels, table } from './helpers'

const turn = (st) => st.get('currentTurn')

test('a pack has 52 different cards, and shuffling is fair', () => {
  expect(new Set(buildShuffledDeck().map((c) => c.label)).size).toBe(52)
  let first = 0
  for (let i = 0; i < 5200; i++) if (buildShuffledDeck()[0].label === 'A♠') first++
  expect(first).toBeGreaterThan(50) // about 100: a bad shuffle gave 200
  expect(first).toBeLessThan(160)
})

test('Free Play: two people who draw the same card end up with different ones', () => {
  const st = table({ Jo: '', Sam: '' }, { deck: '5♠ 6♠' })
  const same = card('K♥')
  st.get('hands').set('Jo', [same])
  st.get('hands').set('Sam', [same])
  expect(freeplay.hasTwins(st.get('hands').toJSON())).toBe(true)
  freeplay.fixTwins(st, ['Jo', 'Sam'])
  expect(labels(hand(st, 'Jo'))).toBe('K♥')
  expect(labels(hand(st, 'Sam'))).toBe('5♠')
  expect(freeplay.hasTwins(st.get('hands').toJSON())).toBe(false)
})

describe('Go Fish', () => {
  const ask = (st, rank) => gofish.askForRank(st, { askerId: 'Jo', targetId: 'Sam', rank })
  test('you get every one they have, and go again', () => {
    const st = table({ Jo: '7♥ 2♣', Sam: '7♠ 7♦ K♠' }, { deck: '3♠' })
    ask(st, '7')
    expect(labels(hand(st, 'Jo'))).toBe('7♥ 2♣ 7♠ 7♦')
    expect(turn(st)).toBe('Jo')
  })
  test('go fish: you draw, and your turn ends, unless you fish what you asked for', () => {
    const st = table({ Jo: '7♥', Sam: 'K♠' }, { deck: '3♠ 7♣' })
    ask(st, '7')
    expect(labels(hand(st, 'Jo'))).toBe('7♥ 3♠')
    expect(turn(st)).toBe('Sam')
    st.set('currentTurn', 'Jo')
    ask(st, '7')
    expect(turn(st)).toBe('Jo')
  })
  test('four of a number is a book', () => {
    const st = table({ Jo: '7♥ 7♣ 7♦ 2♣', Sam: '7♠' })
    ask(st, '7')
    expect(st.get('books').get('Jo')).toEqual(['7'])
    expect(labels(hand(st, 'Jo'))).toBe('2♣')
  })
  test("you can't ask for a number you don't hold, or on somebody else's turn", () => {
    const st = table({ Jo: '7♥', Sam: 'K♠' }, { deck: '3♠' })
    ask(st, 'K')
    gofish.askForRank(st, { askerId: 'Sam', targetId: 'Jo', rank: 'K' })
    expect(labels(hand(st, 'Jo'))).toBe('7♥')
    expect(turn(st)).toBe('Jo')
  })
})

test('Crazy Eights: match the number or suit; an 8 goes on anything and picks the suit', () => {
  const st = table({ Jo: '8♠ 4♥ 5♣', Sam: 'K♦ Q♣' }, { pile: 'K♥', declaredSuit: '' })
  crazy8s.playCard(st, { id: 'Jo', cardId: find(st, 'Jo', '5♣') })
  expect(hand(st, 'Jo')).toHaveLength(3)
  crazy8s.playCard(st, { id: 'Jo', cardId: find(st, 'Jo', '8♠'), chosenSuit: '♣' })
  expect(turn(st)).toBe('Sam')
  crazy8s.playCard(st, { id: 'Sam', cardId: find(st, 'Sam', 'K♦') })
  expect(hand(st, 'Sam')).toHaveLength(2)
  crazy8s.playCard(st, { id: 'Sam', cardId: find(st, 'Sam', 'Q♣') })
  expect(labels(hand(st, 'Sam'))).toBe('K♦')
  expect(st.get('declaredSuit')).toBe('')
})

describe('Black Jack', () => {
  const start = (hands, more) => table(hands, { deck: '4♠ 5♠ 6♠ 9♠ 10♠ Q♠ K♠ 4♣ 5♣ 6♣ 9♣', blackJack: new LiveObject({ dir: 1, pickup: 0, suit: '' }), ...more })
  const lay = (st, id, text, suit) => blackjack.doPlay(st, { id, cardIds: text.split(' ').map((l) => find(st, id, l)), suit })
  test('2s and Black Jacks stack up until somebody takes the lot', () => {
    const st = start({ Jo: '2♠ 2♥ 4♥', Sam: 'J♠ 4♦', Al: '9♦' }, { pile: '2♦' })
    lay(st, 'Jo', '2♥ 2♠')
    lay(st, 'Sam', 'J♠')
    expect(st.get('blackJack').get('pickup')).toBe(11)
    blackjack.doTake(st, 'Al')
    expect(hand(st, 'Al')).toHaveLength(12)
    expect(st.get('blackJack').get('pickup')).toBe(0)
    expect(turn(st)).toBe('Jo')
  })
  test('a Red Jack cancels the pick-up', () => {
    const st = start({ Jo: '2♥ 4♥', Sam: 'J♥ 4♦' }, { pile: '4♥' })
    lay(st, 'Jo', '2♥')
    lay(st, 'Sam', 'J♥')
    expect(st.get('blackJack').get('pickup')).toBe(0)
  })
  test('an 8 misses a player out, a 7 turns play round, two 7s turn it back', () => {
    const st = start({ Jo: '8♥ 4♥', Sam: '9♥ 9♠', Al: '7♥ 4♠', Bo: '7♠ 7♦ 4♦' }, { pile: 'K♥' })
    lay(st, 'Jo', '8♥')
    expect(turn(st)).toBe('Al')
    lay(st, 'Al', '7♥')
    expect(turn(st)).toBe('Sam')
    st.set('currentTurn', 'Bo')
    lay(st, 'Bo', '7♠ 7♦')
    expect(turn(st)).toBe('Al')
  })
  test('a 3 is invisible: the card under it still counts', () => {
    const st = start({ Jo: '3♠ 4♥', Sam: '9♥ 9♠' }, { pile: 'K♥' })
    lay(st, 'Jo', '3♠')
    lay(st, 'Sam', '9♠')
    expect(hand(st, 'Sam')).toHaveLength(2)
    lay(st, 'Sam', '9♥')
    expect(hand(st, 'Sam')).toHaveLength(1)
  })
})

describe('Snap', () => {
  const start = (hands, pile) => table(hands, { pile, snap: new LiveObject({}) })
  test('the fastest gets the pile, whoever reached the server first', () => {
    const st = start({ Jo: '2♠', Sam: '3♠', Al: '4♠' }, '7♥ 7♠ K♠')
    const match = st.get('discardPile').get(0).id
    snap.claimSnap(st, 'Jo', match, 900)
    snap.claimSnap(st, 'Al', match, 400)
    snap.awardPile(st, match)
    expect(hand(st, 'Al')).toHaveLength(4)
    snap.awardPile(st, match) // a slow phone doing it again changes nothing
    expect(hand(st, 'Al')).toHaveLength(4)
  })
  test("a mis-snap costs 5 cards; a real snap never does", () => {
    const st = start({ Jo: '2♠ 3♠ 4♠ 5♠ 6♠ 8♠', Sam: '3♥' }, '7♥ K♠')
    snap.wrongSnap(st, 'Jo')
    expect(hand(st, 'Jo')).toHaveLength(1)
    const real = start({ Jo: '2♠ 3♠', Sam: '3♥' }, '7♥ 7♠')
    snap.wrongSnap(real, 'Jo')
    expect(hand(real, 'Jo')).toHaveLength(2)
  })
  test("mis-snapping your last cards away on your turn doesn't freeze the game", () => {
    const st = start({ Jo: '2♠ 3♠', Sam: '3♥', Al: '' }, '7♥ K♠')
    snap.wrongSnap(st, 'Jo')
    expect(turn(st)).toBe('Sam')
    const last = start({ Jo: '2♠ 3♠', Sam: '' }, '7♥ K♠')
    snap.wrongSnap(last, 'Jo') // nobody would have any cards left
    expect(hand(last, 'Jo')).toHaveLength(4)
  })
})

describe('Old Maid', () => {
  test('pairs go, and the rest stay in the order they were', () => {
    const { newHand, pairsRemoved } = oldmaid.extractPairs(cards('K♠ 3♥ Q♥ 3♠ 2♦ K♥ K♦'))
    expect(labels(newHand)).toBe('Q♥ 2♦ K♦')
    expect(pairsRemoved).toBe(2)
  })
  test('the Queen can be anywhere in your hand', () => {
    const spots = [0, 0, 0]
    for (let i = 0; i < 600; i++) {
      const st = table({ Jo: '2♠ 5♠', Sam: 'Q♥ 9♠' })
      oldmaid.takeCard(st, { fromId: 'Sam', toId: 'Jo', index: 0 })
      spots[hand(st, 'Jo').findIndex((c) => rankOf(c) === 'Q')]++
    }
    for (const n of spots) expect(n).toBeGreaterThan(120) // 200 each if it's fair
  })
  test('it starts with somebody who has cards', () => {
    for (let i = 0; i < 300; i++) {
      const st = table({ Jo: '', Sam: '' })
      oldmaid.setupOldMaid({ storage: st, playerIds: ['Jo', 'Sam'] })
      expect(hand(st, turn(st)).length).toBeGreaterThan(0)
    }
  })
})

test('Sevens: a 7 starts a row, then the cards either side; you can only pass when stuck', () => {
  const st = table({ Jo: '6♥ 7♥ K♠', Sam: '9♥ 8♥' })
  sevens.playCard(st, { id: 'Jo', cardId: find(st, 'Jo', '6♥') })
  sevens.pass(st, 'Jo')
  expect(turn(st)).toBe('Jo')
  sevens.playCard(st, { id: 'Jo', cardId: find(st, 'Jo', '7♥') })
  sevens.playCard(st, { id: 'Sam', cardId: find(st, 'Sam', '9♥') })
  expect(hand(st, 'Sam')).toHaveLength(2)
  sevens.playCard(st, { id: 'Sam', cardId: find(st, 'Sam', '8♥') })
  sevens.playCard(st, { id: 'Jo', cardId: find(st, 'Jo', '6♥') })
  expect(labels(hand(st, 'Jo'))).toBe('K♠')
})

describe('Knockout Whist', () => {
  test('follow suit if you can; trumps win, then the highest of the suit led', () => {
    const mine = cards('2♥ K♠')
    expect(knockout.legalWhistPlay(mine[1], mine, '♥')).toBe(false)
    expect(knockout.legalWhistPlay(mine[1], mine, '♦')).toBe(true)
    const trick = [['Jo', '10♥'], ['Sam', 'A♥'], ['Al', 'A♦']].map(([player, label]) => ({ player, label }))
    expect(knockout.whistTrickWinner(trick, '♥', '♣')).toBe('Sam')
    expect(knockout.whistTrickWinner(trick, '♥', '♦')).toBe('Al')
  })
  test("clearing a trick twice doesn't count it twice, or clear the next one", () => {
    const st = table({ Jo: '', Sam: '' })
    knockout.setupKnockoutWhist({ storage: st, playerIds: ['Jo', 'Sam'] })
    const w = st.get('whist')
    w.set('trickWinner', 'Jo')
    const id = knockout.trickId(w.toJSON())
    knockout.resolveTrick(st, id)
    w.set('trickWinner', 'Sam') // the next trick's done, and a slow phone clears the old one
    knockout.resolveTrick(st, id)
    expect(w.get('tricksWon')).toEqual({ Jo: 1, Sam: 0 })
    expect(w.get('trickWinner')).toBe('Sam')
  })
  test("your first knock-out is a dog's life, the second is out", () => {
    const st = table({ Jo: '', Sam: '', Al: '' })
    knockout.setupKnockoutWhist({ storage: st, playerIds: ['Jo', 'Sam', 'Al'] })
    const w = st.get('whist')
    w.set('tricksWon', { Jo: 4, Sam: 3, Al: 0 })
    knockout.endWhistRound(st)
    expect(w.get('dogs')).toEqual(['Al'])
    expect(hand(st, 'Al')).toHaveLength(1)
    expect(hand(st, 'Jo')).toHaveLength(6)
    expect(w.get('trumpPicker')).toBe('Jo')
    w.set('tricksWon', { Jo: 4, Sam: 2, Al: 0 })
    knockout.endWhistRound(st)
    expect(w.get('alive')).toEqual(['Jo', 'Sam'])
  })
})

describe('Shithead', () => {
  const ok = (c, top) => shithead.canPlay(card(c), top ? card(top) : null)
  test('what goes on what', () => {
    expect(ok('9♠', '9♥')).toBe(true)
    expect(ok('8♠', '9♥')).toBe(false)
    expect(ok('2♠', 'A♥')).toBe(true)
    expect(ok('4♠', '2♥')).toBe(true)
    expect(ok('8♠', '7♥')).toBe(false) // 7 or lower…
    expect(ok('7♠', '7♥')).toBe(true)
    expect(ok('10♠', '7♥')).toBe(false) // …so a 10 can't burn a 7
    expect(ok('10♠', 'A♥')).toBe(true)
  })
  test('a 3 is glass: you see through it to the card below', () => {
    expect(shithead.effectiveTop(cards('K♠ 3♠ 3♥')).label).toBe('K♠')
  })
  test('a 10 burns the pile and you go again; so does four of a kind', () => {
    for (const [pile, mine] of [['K♠', '10♠ 4♠ 5♠ 6♠'], ['9♠ 9♥ 9♦', '9♣ 4♠ 5♠ 6♠']]) {
      const st = table({ Jo: mine, Sam: '4♥' }, { pile })
      const shed = st.get('shed')
      for (const [k, v] of Object.entries({ phase: 'play', faceDown: {}, finished: [], burned: 0, 'fu:Jo': [], 'fu:Sam': [] })) shed.set(k, v)
      shithead.play(st, { id: 'Jo', source: 'hand', keys: [hand(st, 'Jo')[0].id] })
      expect(st.get('discardPile')).toHaveLength(0)
      expect(turn(st)).toBe('Jo')
    }
  })
})

describe('Big Two', () => {
  const combo = (text) => bigtwo.identifyCombo(cards(text))
  const beats = (a, b) => bigtwo.comboBeats(combo(a), combo(b))
  test('2s are highest, and suits break ties: ♦ ♣ ♥ ♠', () => {
    expect(beats('2♦', 'A♠')).toBe(true)
    expect(beats('9♠', '9♥')).toBe(true)
    expect(beats('9♦', '9♣')).toBe(false)
    expect(beats('4♦ 4♣', '3♠ 3♥')).toBe(true)
  })
  test('five-card hands: straight < flush < full house < four of a kind < straight flush', () => {
    const up = ['4♦ 5♣ 6♦ 7♦ 8♦', '3♥ 5♥ 7♥ 9♥ J♥', '3♠ 3♥ 3♦ 4♠ 4♥', '5♠ 5♥ 5♦ 5♣ 3♠', '4♠ 5♠ 6♠ 7♠ 8♠']
    for (let i = 1; i < up.length; i++) expect(beats(up[i], up[i - 1]), up[i]).toBe(true)
    expect(combo('4♦ 5♣ 6♦ 7♦ 9♦')).toBe(null)
  })
  test('the first play has to have the 3♦ in it', () => {
    expect(bigtwo.isLegalPlay(cards('4♦'), null, true)).toBe(false)
    expect(bigtwo.isLegalPlay(cards('3♦ 3♠'), null, true)).toBe(true)
  })
  test("everyone passes and the last to play leads again; you can't pass when leading", () => {
    const st = table({ Jo: '3♦ 9♠ 4♦', Sam: '4♠ 5♠', Al: '6♠ 7♠' })
    bigtwo.setupBigTwo({ storage: st, playerIds: ['Jo', 'Sam', 'Al'] })
    st.set('currentTurn', 'Jo')
    st.get('hands').set('Jo', cards('3♦ 9♠ 4♦'))
    st.get('bigTwo').set('mustStartWith3D', true)
    bigtwo.doPass(st, { id: 'Jo' })
    expect(turn(st)).toBe('Jo')
    bigtwo.doPlay(st, { id: 'Jo', cardIds: [find(st, 'Jo', '3♦')] })
    bigtwo.doPass(st, { id: 'Sam' })
    bigtwo.doPass(st, { id: 'Al' })
    expect(turn(st)).toBe('Jo')
    expect(st.get('bigTwo').get('trickType')).toBe(null)
  })
})
