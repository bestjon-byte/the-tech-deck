import { useSyncExternalStore } from 'react'
import { load, save, loadJson, saveJson } from './store'

// ── Your chip bank 💰 ──────────────────────────────────────
// Poker chips you keep between games and take into any room. They're saved on
// THIS phone (like the mute setting), so they're yours whatever room you join.
//   bankToBring()  — what you sit down with: your saved chips, or a fresh
//                    FRESH_BANK if you've never played or you went bust
//   setBank(n)     — set it
//   useBank()      — re-render when it changes
// The room learns each player's bank through Liveblocks presence (see
// BankPresence in App.jsx), so the host's phone can seat everyone with theirs.

export const FRESH_BANK = 1000
const BANK_KEY = 'tech-deck-bank'

const saved = load(BANK_KEY)
let bank = saved !== null && Number.isFinite(Number(saved)) ? Number(saved) : null // null = never played

const listeners = new Set()
export const getBank = () => bank
export const isBroke = () => bank !== null && bank <= 0
export const bankToBring = () => (bank > 0 ? bank : FRESH_BANK)

export function setBank(value) {
  const n = Math.max(0, Math.floor(Number(value) || 0))
  if (n === bank) return
  bank = n
  save(BANK_KEY, String(n))
  listeners.forEach((fn) => fn())
}

// ── At a poker table 🤠 ──
// The bank goes up or down by what you win or lose AT THAT TABLE. It's never just
// set to your stack: you might have won more chips in another room since you left.
//   table  — the table's ID       bought — what you sat down with
//   stack  — what's in front of you now
const SEAT_KEY = 'tech-deck-poker-seat' // { table, stack }: where we'd got up to
export function bankFromTable(table, bought, stack) {
  if (!table) return
  const seat = loadJson(SEAT_KEY)
  const last = seat?.table === table ? seat.stack : bought ?? stack
  saveJson(SEAT_KEY, { table, stack })
  if (stack !== last) setBank(bankToBring() + stack - last)
}
export function sitDownWith(table) {
  const stack = bankToBring()
  saveJson(SEAT_KEY, { table, stack })
  return stack
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const useBank = () => useSyncExternalStore(subscribe, getBank)

// Everyone's bank in the room: mine, plus what each other phone shares in its
// presence. Passed to a game's setup as `banks` (poker seats people with it).
export function banksInRoom(myName, others) {
  const banks = { [myName]: bankToBring() }
  for (const o of others) if (o.presence.playerId) banks[o.presence.playerId] = o.presence.bank
  return banks
}

// "3,450" — or "12.3k" once it gets big, so it fits a top bar or a seat.
export function chipText(n) {
  if (n == null) return '—'
  if (n >= 10000) return `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '')}k`
  return n.toLocaleString()
}
