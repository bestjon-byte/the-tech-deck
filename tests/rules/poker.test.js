import { describe, expect, test, vi } from 'vitest'
import * as poker from '../../src/games/poker/rules'
import { cards, table } from './helpers'
import { pick, play, GAMES, deal } from './play'

const best = (text) => poker.bestHand(cards(text))
const beats = (a, b) => poker.compareScores(best(a).score, best(b).score)

describe('Hands', () => {
  test('every kind of hand beats the one below it', () => {
    const up = [
      '2♠ 4♥ 6♦ 8♣ 10♠ Q♥ K♦', '2♠ 2♥ 6♦ 8♣ 10♠ Q♥ K♦', '2♠ 2♥ 6♦ 6♣ 10♠ Q♥ K♦', '2♠ 2♥ 2♦ 8♣ 10♠ Q♥ K♦',
      '3♠ 4♥ 5♦ 6♣ 7♠ Q♥ K♦', '2♠ 4♠ 6♠ 8♠ 10♠ Q♥ K♦', '2♠ 2♥ 2♦ 8♣ 8♠ Q♥ K♦', '2♠ 2♥ 2♦ 2♣ 10♠ Q♥ K♦',
      '3♠ 4♠ 5♠ 6♠ 7♠ Q♥ K♦', '10♠ J♠ Q♠ K♠ A♠ 2♥ 3♦',
    ]
    up.forEach((h, i) => {
      expect(poker.HAND_NAMES[best(h).score[0]]).toBe(poker.HAND_NAMES[i])
      if (i) expect(beats(h, up[i - 1])).toBeGreaterThan(0)
    })
  })
  test('A 2 3 4 5 is a straight, but the lowest one; a kicker breaks a tie', () => {
    expect(beats('2♠ 3♥ 4♦ 5♣ 6♠ J♥ Q♦', 'A♠ 2♥ 3♦ 4♣ 5♠ 9♥ J♦')).toBeGreaterThan(0)
    expect(beats('A♠ A♥ K♦ 7♣ 5♠ 3♥ 2♦', 'A♦ A♣ Q♦ 7♥ 5♥ 3♠ 2♣')).toBeGreaterThan(0)
    expect(beats('A♠ K♥ Q♦ J♣ 9♠ 3♥ 2♦', 'A♦ K♣ Q♥ J♥ 9♥ 4♠ 2♣')).toBe(0) // only the best five count
  })
})

test('all in for less: you can only win what you could match', () => {
  const pots = poker.buildPots({ Jo: 100, Sam: 300, Al: 300, Bo: 50 }, ['Jo', 'Sam', 'Al'])
  expect(pots).toEqual([{ amount: 350, eligible: ['Jo', 'Sam', 'Al'] }, { amount: 400, eligible: ['Sam', 'Al'] }])
})

const total = (st) => {
  const pk = st.get('poker').toJSON()
  const inPot = ['betting', 'runout'].includes(pk.phase) ? poker.potOf(pk) : 0
  return Object.values(pk.chips).reduce((a, b) => a + b, 0) + inPot
}

test('chips are never made or lost, right to the end of the game', () => {
  const game = GAMES.find((g) => g.id === 'poker')
  for (let i = 0; i < 15; i++) {
    const players = ['Jo', 'Sam', 'Al', 'Bo', 'Cy'].slice(0, 2 + (i % 4))
    play(game, deal(game, players), players, (st) => expect(total(st)).toBe(players.length * poker.START_CHIPS))
  }
})

describe('Leaving the table', () => {
  const start = () => {
    vi.spyOn(Math, 'random').mockReturnValueOnce(0)
    const st = table({ Jo: '', Sam: '', Al: '' })
    poker.setupPoker({ storage: st, playerIds: ['Jo', 'Sam', 'Al'], banks: { Jo: 2000, Sam: 1500 } })
    return st
  }
  const pk = (st) => st.get('poker').toJSON()
  test('you sit down with your bank', () => {
    expect(pk(start()).bought).toEqual({ Jo: 2000, Sam: 1500, Al: poker.START_CHIPS })
  })
  test("you're folded, your chips go with you, and you're not dealt in again", () => {
    const st = start()
    const out = st.get('currentTurn')
    poker.leaveTable(st, out)
    expect(pk(st).folded).toContain(out)
    expect(pk(st).chips[out]).toBe(0)
    expect(st.get('currentTurn')).not.toBe(out)
    poker.doAction(st, { id: st.get('currentTurn'), kind: 'fold' })
    poker.nextHand(st, 1)
    expect(pk(st).inHand).not.toContain(out)
  })
  test('sitting back down deals you in from the next hand', () => {
    const st = start()
    const out = st.get('currentTurn')
    poker.leaveTable(st, out)
    poker.sitDown(st, out, 700)
    expect(pk(st).chips[out]).toBe(700)
    poker.doAction(st, { id: st.get('currentTurn'), kind: 'fold' })
    poker.nextHand(st, 1)
    expect(pk(st).inHand).toContain(out)
  })
  test("somebody who's gone bust can't", () => {
    const st = start()
    st.get('poker').set('chips', { ...pk(st).chips, Al: 0 })
    st.get('poker').set('busted', ['Al'])
    poker.sitDown(st, 'Al', 1000)
    expect(pk(st).chips.Al).toBe(0)
  })
  test('people coming and going never make or lose a chip', () => {
    for (let i = 0; i < 40; i++) {
      const st = start()
      let expected = total(st)
      for (let k = 0; k < 60 && pk(st).phase !== 'gameOver'; k++) {
        const who = pick(['Jo', 'Sam', 'Al']), now = pk(st), id = st.get('currentTurn')
        if (Math.random() < 0.08 && !now.gone.includes(who)) {
          const folded = total(st)
          const took = (() => { const before = pk(st).chips[who]; poker.leaveTable(st, who); return before })()
          // Folding on the way out can win somebody the pot, but only the leaver's stack goes.
          expect(total(st)).toBe(folded - took)
          expected = total(st)
        } else if (Math.random() < 0.1 && poker.canSitDown(now, ['Jo', 'Sam', 'Al'], who) ) {
          poker.sitDown(st, who, 500)
          expected = expected + 500
        } else if (now.phase === 'handOver') poker.nextHand(st, now.handNo)
        else if (now.phase === 'runout') poker.runoutStep(st, now.handNo, now.board.length)
        else poker.doAction(st, { id, kind: poker.optionsFor(now, id).toCall > 0 ? 'call' : 'check' })
        expect(total(st)).toBe(expected)
      }
    }
  })
})
