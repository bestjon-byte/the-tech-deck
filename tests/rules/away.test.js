// 📵 Playing for somebody whose phone has gone (engine/cover.js).
import { describe, expect, test } from 'vitest'
import { plain } from '../../src/liveblocks.config'
import { startCover, stopCover, waitingFor } from '../../src/engine/cover'
import { isOver } from '../../src/engine/spectate'
import { resolveTrick, trickId } from '../../src/games/knockout/rules'
import { startPlay } from '../../src/games/shithead/rules'
import { awardPile, claimSnap } from '../../src/games/snap/rules'
import { rankOf } from '../../src/lib/cards'
import { nextHand, runoutStep } from '../../src/games/poker/rules'
import { GAMES, deal } from './play'

// What happens between goes.
const BETWEEN = {
  // Every card's been flipped and the last two match: it's waiting for a snap, and rightly.
  snap(st, r) {
    const [a, b] = r.discardPile
    if (!b || rankOf(a) !== rankOf(b) || r.playerOrder.some((p) => r.hands[p].length)) return false
    claimSnap(st, 'Jo', a.id, 300)
    awardPile(st, a.id)
    return true
  },
  knockout: (st, r) => r.whist.trickWinner && (resolveTrick(st, trickId(r.whist)), true),
  shithead: (st, r) => r.shed.phase === 'swap' && r.playerOrder.every((p) => r.shed[`ready:${p}`]) && (startPlay(st), true),
  poker: (st, { poker: pk }) => (pk.phase === 'handOver' ? (nextHand(st, pk.handNo), true) : pk.phase === 'runout' && (runoutStep(st, pk.handNo, pk.board.length), true)),
}

describe('everybody is away: the game still always moves on', () => {
  test.each(GAMES.filter((g) => g.moveFor).map((g) => [g.name, g]))('%s', (_, game) => {
    for (const n of [2, 3, 4]) {
      const st = deal(game, ['Jo', 'Sam', 'Al', 'Bo'].slice(0, n))
      for (let i = 0; i < 400; i++) {
        const before = plain(st)
        if (isOver(game, before)) break
        if (BETWEEN[game.id]?.(st, before)) continue
        const who = waitingFor(game, before)
        expect(who).toBeTruthy()
        game.moveFor(st, who)
        expect(JSON.stringify(plain(st)), `${who} is stuck`).not.toBe(JSON.stringify(before))
      }
    }
  })
})

test("a turn-based game that can't be covered has to say why here", () => {
  const cant = GAMES.filter((g) => g.kind !== 'talk' && !g.moveFor).map((g) => g.id)
  expect(cant).toEqual(['freeplay', 'statattack']) // no turns · its board picks for you already
})

test('covering starts and stops, even in a room from before it existed', () => {
  const st = deal(GAMES.find((g) => g.id === 'sevens'), ['Jo', 'Sam'])
  st.delete('cover')
  stopCover(st, 'Jo')
  startCover(st, 'Jo')
  expect(plain(st).cover).toEqual({ Jo: true })
  stopCover(st, 'Jo')
  expect(plain(st).cover).toEqual({})
})
