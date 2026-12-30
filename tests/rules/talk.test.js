// The talking games: scoring, and the moves that mustn't count twice.
import { beforeAll, describe, expect, test, vi } from 'vitest'
import * as imposter from '../../src/games/imposter/rules'
import * as dial from '../../src/games/dial/rules'
import * as scribble from '../../src/games/scribble/rules'
import * as joshage from '../../src/games/joshage/rules'
import * as gobble from '../../src/games/gobble/rules'
import * as note from '../../src/games/note/rules'
import * as statattack from '../../src/games/statattack/rules'
import { QUESTIONS } from '../../src/games/joshage/questions'
import { PHRASES } from '../../src/games/gobble/phrases'
import { CATEGORIES } from '../../src/games/imposter/words'
import { DIAL_CARDS } from '../../src/games/dial/cards'
import { table } from './helpers'

const P = ['Jo', 'Sam', 'Al', 'Bo']
const room = (setup, options) => {
  const st = table(Object.fromEntries(P.map((p) => [p, ''])))
  setup({ storage: st, playerIds: P, options, host: 'Jo' })
  return st
}
beforeAll(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} }))

describe('Imposter', () => {
  test('points: spotting them is worth it even if the table gets it wrong', () => {
    const votes = { Sam: 'Jo', Al: 'Sam', Bo: 'Sam', Jo: 'Sam' }
    expect(imposter.scoreRound({ order: P, imposter: 'Jo', votes, caught: false })).toEqual({ Jo: 2, Sam: 1, Al: 0, Bo: 0 })
  })
  test('a tie votes nobody out', () => {
    expect(imposter.tallyVotes({ Jo: 'Sam', Sam: 'Jo' }, P)).toMatchObject({ accused: '', tie: true })
    expect(imposter.tallyVotes({ Jo: 'Sam', Al: 'Sam', Sam: 'Jo' }, P)).toMatchObject({ accused: 'Sam', tie: false })
  })
  test("an Imposter who knows it never goes first, and only they don't get the word", () => {
    for (let i = 0; i < 100; i++) {
      const s = room(imposter.setupImposter, { mode: 'clueless' }).get('imposter').toJSON()
      expect(s.speakOrder[0]).not.toBe(s.imposter)
      for (const p of P) expect(imposter.secretFor(s, p).word).toBe(p === s.imposter ? undefined : s.word)
    }
  })
  test('everyone gets a fair go at being it', () => {
    const n = Object.fromEntries(P.map((p) => [p, 0]))
    for (let i = 0; i < 4000; i++) n[imposter.pickImposter(P)]++
    for (const p of P) expect(n[p]).toBeGreaterThan(850)
  })
  test('two phones moving the round on only moves it once', () => {
    const st = room(imposter.setupImposter, { mode: 'clueless' })
    imposter.startClues(st, 1)
    imposter.skipToVote(st, 1)
    for (const p of P) imposter.castVote(st, p, P.find((x) => x !== p), 1)
    imposter.countVotes(st, 1)
    imposter.makeGuess(st, '', '', 1)
    imposter.nextRound(st, 1)
    imposter.nextRound(st, 1)
    expect(st.get('imposter').get('round')).toBe(2)
  })
})

test('Dial It In: the closer the better, and the clue-giver gets the average', () => {
  expect([50, 54, 61, 68, 69].map((g) => dial.pointsFor(g, 50))).toEqual([4, 4, 3, 2, 0])
  expect(dial.giverPoints({ Sam: 4, Al: 3 })).toBe(4)
  expect(dial.giverPoints({})).toBe(0)
})

describe('Scribble Whispers', () => {
  test('nobody gets the same chain twice, and every chain ends on a guess', () => {
    for (let n = 3; n <= 8; n++) {
      const chain = Array.from({ length: n }, (_, i) => `p${i}`)
      const steps = scribble.stepsFor(n)
      expect(scribble.kindOf(steps - 1)).toBe('guess')
      for (const p of chain) {
        const books = Array.from({ length: steps }, (_, step) => scribble.bookOf(chain, p, step))
        expect(new Set(books).size).toBe(steps)
        books.forEach((b, step) => expect(scribble.workerOf(chain, b, step)).toBe(p))
      }
    }
  })
  test('the same words, near enough, is a perfect chain', () => {
    expect(scribble.sameWords('A Cat, driving the BUS!', 'cat drive a bus')).toBe(true)
    expect(scribble.sameWords('a cat on a bus', 'a dog on a bus')).toBe(false)
  })
  test("you can't like your own page, or one that's not been shown yet", () => {
    const st = room(scribble.setupScribble, { rounds: 1 })
    const s = st.get('scribble')
    while (s.get('phase') === 'play') scribble.fillMissing(st, 1, s.get('step'))
    const by = s.get('chain')[0]
    s.get('e:0:0').set('auto', false)
    scribble.reactPage(st, by, 1, 0, 0, 'lol')
    scribble.reactPage(st, P.find((p) => p !== by), 1, 0, 0, 'lol')
    scribble.reactPage(st, by, 1, 1, 0, 'lol')
    expect(s.keys().filter((k) => k.startsWith('react:'))).toHaveLength(1)
  })
})

describe('Joshage', () => {
  const item = { answer: 'Unicorn', alts: ['Unicorns'], fibs: ['Goat', 'Haggis', 'Otter', 'Stag', 'Puffin'] }
  test("you can't write the truth, however you spell it", () => {
    for (const t of ['unicorn', 'The Unicorns!', 'Unicron', 'a white unicorn']) expect(joshage.checkLie(item, t), t).toBe('truth')
    expect(joshage.checkLie(item, 'Badger')).toBe(null)
    expect(joshage.checkLie(item, 'the badgers', ['Badger'])).toBe('taken')
    expect(joshage.checkLie(item, ' ')).toBe('empty')
  })
  test('there are always at least five to choose from, one of them true', () => {
    const opts = joshage.buildOptions(item, { Jo: 'Badger' })
    expect(opts.length).toBeGreaterThanOrEqual(joshage.MIN_OPTIONS)
    expect(opts.filter((o) => o.kind === 'truth')).toHaveLength(1)
  })
  test('scoring: the truth, fooling people, and the big one at the end', () => {
    const opts = [{ id: 't', kind: 'truth', by: [] }, { id: 'l0', kind: 'lie', by: ['Jo'] }, { id: 'h0', kind: 'house', by: [] }]
    const s = { order: P, opts, mult: 1, 'pick:Sam': 't', 'pick:Al': 'l0', 'pick:Bo': 'l0', 'pick:Jo': 'h0', 'like:Sam': ['l0'] }
    expect(joshage.scoreQuestion(s).gains).toEqual({ Jo: 1100, Sam: 1000, Al: 0, Bo: 0 })
    expect(joshage.scoreQuestion({ ...s, mult: 3 }).gains.Sam).toBe(3000)
    expect([1, 4, 5, 6, 7].map((q) => joshage.multFor(q, 7))).toEqual([1, 2, 2, 2, 3])
  })
  test('no question gives its own answer away in the fibs', () => {
    for (const q of QUESTIONS) for (const f of q.fibs) expect(joshage.isTruth(q, f), `${q.text} → ${f}`).toBe(false)
  })
})

test('Gobbledygook: a hint makes it worth less, and the judge can change their mind', () => {
  const st = room(gobble.setupGobble, {})
  const g = st.get('gobble'), judge = g.get('judge')
  const [a, b] = P.filter((p) => p !== judge)
  gobble.award(st, a, a, 1) // not the judge
  expect(g.get('phase')).toBe('play')
  gobble.award(st, judge, a, 1)
  gobble.changeWinner(st, judge, b, 1)
  expect(g.get('scores')).toMatchObject({ [a]: 0, [b]: 2 })
  gobble.nextPhrase(st, 1)
  gobble.giveHint(st, judge, 2)
  gobble.award(st, judge, a, 2)
  expect(st.get('gobble').get('scores')[a]).toBe(1)
})

test('Dodgy Note: used magnets come back as the same kind of word, and nothing is on a fridge twice', () => {
  const tray = note.newTray('innocent')
  const all = note.TRAY - 1 // there are two -s magnets on purpose
  expect(new Set(tray).size).toBe(all)
  const next = note.refill(tray, [0, 1, 7], 'innocent')
  expect(next[0]).not.toBe(tray[0])
  expect(new Set(next).size).toBe(all)
  expect(note.noteText(['lick', '-ing', 'squeeze', '-ing', 'dad', '-s', '-!'])).toBe('licking squeezing dads!')
})

test('Stat Attack: no card is lost, and a draw goes in the middle', () => {
  const st = room(statattack.setupStatAttack, { pack: 'cars', limit: 'all' })
  const s = st.get('statAttack')
  const all = () => P.reduce((n, p) => n + statattack.pileOf(s, p).length, 0) + s.get('pot').length
  const start = all()
  for (let i = 0; i < 200 && s.get('phase') !== 'over'; i++) {
    const stat = ['speed', 'power', 'weight', 'length', 'year', 'price'].find((id) => statattack.pickStat(st, s.get('chooser'), id, s.get('round')))
    expect(stat).toBeTruthy()
    const { tied } = s.get('result'), pot = s.get('pot').length
    statattack.finishRound(st, s.get('round'))
    expect(all()).toBe(start)
    if (tied.length && s.get('phase') !== 'over' && statattack.stillIn(s, P).length > 1) expect(s.get('pot').length).toBeGreaterThan(pot)
  }
})

test('nothing is in the word lists twice', () => {
  const twice = (list) => list.filter((x, i) => list.indexOf(x) !== i)
  expect(twice(QUESTIONS.map((q) => q.text))).toEqual([])
  expect(twice(PHRASES.map((p) => p.real.toLowerCase()))).toEqual([])
  expect(twice(DIAL_CARDS.map((c) => `${c.left}/${c.right}`))).toEqual([])
  for (const c of CATEGORIES) expect(twice(c.entries.map((e) => e.word)), c.name).toEqual([])
})
