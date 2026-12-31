// Chips: the bank on your phone, and paying out at the end of a game.
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { capToBanks, payTo } from '../../src/engine/stakes'

test('payTo: the losers pay the winner', () => {
  expect(payTo('Jo', ['Jo', 'Sam', 'Al'], (p) => (p === 'Sam' ? 3 : 1))).toEqual({ Jo: 4, Sam: -3, Al: -1 })
})

test("nobody loses more than they've got, and the winners share what was really paid", () => {
  const { chips, capped } = capToBanks({ Jo: 300, Sam: -200, Al: -100 }, { Jo: 0, Sam: 50, Al: 500 })
  expect(chips).toEqual({ Jo: 150, Sam: -50, Al: -100 })
  expect(capped).toEqual(['Sam'])
})

describe('the bank', () => {
  let bank
  beforeEach(async () => {
    const saved = new Map()
    vi.stubGlobal('localStorage', { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)), removeItem: (k) => saved.delete(k) })
    vi.resetModules()
    bank = await import('../../src/lib/bank')
  })
  test('a poker table moves it by what you win or lose there', () => {
    bank.setBank(1000)
    bank.bankFromTable('t1', 1000, 1000)
    bank.bankFromTable('t1', 1000, 1400)
    expect(bank.getBank()).toBe(1400)
  })
  test("coming back to an old table can't undo chips won somewhere else", () => {
    bank.setBank(1000)
    bank.bankFromTable('t1', 1000, 900)
    bank.setBank(5000)
    bank.bankFromTable('t1', 1000, 900)
    expect(bank.getBank()).toBe(5000)
  })
  test('going bust gives you a fresh start', () => {
    bank.setBank(0)
    expect(bank.isBroke()).toBe(true)
    expect(bank.bankToBring()).toBe(bank.FRESH_BANK)
  })
})
