// Every game, played to the end with random moves: does it finish, are all the
// cards still there, and do the chips add up?
import { describe, expect, test } from 'vitest'
import { GAMES, NAMES, deal, handOf, plain, play } from './play'

const PACK = { oldmaid: 51 }
const CARDS = ['freeplay', 'gofish', 'crazy8s', 'blackjack', 'snap', 'oldmaid', 'sevens', 'bigtwo', 'poker']

// Every card in the room, wherever it is.
function allCards(root) {
  return [
    ...Object.values(root.hands).flat(), ...root.deck, ...root.discardPile,
    ...(root.gameMode === 'poker' ? root.poker.board : []),
  ]
}

const sizes = (game) => {
  const least = game.minPlayers ?? 2, most = Math.min(game.maxPlayers ?? 8, 8)
  return [...new Set([least, least + 1, 4, 6, most])].filter((n) => n >= least && n <= most)
}
const cases = GAMES.flatMap((game) => sizes(game).map((n) => [game.name, n, game]))

describe('a whole game', () => {
  test.each(cases)('%s with %i', (_, n, game) => {
    const players = NAMES.slice(0, n)
    for (let i = 0; i < 6; i++) {
      const st = deal(game, players)
      let moves = 0
      play(game, st, players, () => {
        if (++moves > 400 && moves % 25) return // check every move at first, then some
        const root = plain(st)
        if (!CARDS.includes(game.id)) return
        const cards = allCards(root)
        const ids = new Set(cards.map((c) => c.id))
        expect(ids.size, 'a card is in two places').toBe(cards.length)
        if (['bigtwo', 'poker', 'gofish'].includes(game.id)) return // played cards / books leave the room
        if (game.id === 'oldmaid') return expect(cards.length % 2).toBe(1) // pairs go, the Queen stays
        expect(cards.length, 'cards have gone missing').toBe(PACK[game.id] ?? 52)
      })
      const root = plain(st)
      if (game.id === 'freeplay') continue // never ends
      const over = game.isOver ? game.isOver(root) : game.stakes ? game.stakes.settle(root) !== null : root[game.id].phase === 'over'
      expect(over, `${game.name} never finished`).toBe(true)
      if (game.stakes) {
        const { points } = game.stakes.settle(root)
        expect(Object.values(points).reduce((a, b) => a + b, 0), 'the payout has to add up to nothing').toBeCloseTo(0)
      }
    }
  })
})

test('every game says what it needs to', () => {
  expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length)
  for (const g of GAMES) {
    expect(g.Board, g.name).toBeTypeOf('function')
    expect(g.rules.howTo.length, g.name).toBeGreaterThan(0)
    expect(g.lobbyHint?.(g.minPlayers ?? 2) ?? '', g.name).toBeTypeOf('string')
    for (const o of g.options ?? []) expect(o.choices.some((c) => c.value === o.default), `${g.name}: ${o.id}`).toBe(true)
  }
})

test('everyone gets the same number of cards, however many there are', () => {
  for (const id of ['freeplay', 'gofish', 'crazy8s', 'blackjack', 'shithead', 'poker']) {
    const game = GAMES.find((g) => g.id === id)
    const players = [...NAMES, 'Al', 'Bo']
    const st = deal(game, players)
    if (id !== 'gofish') expect(new Set(players.map((p) => handOf(st, p).length)).size, id).toBe(1)
  }
})
