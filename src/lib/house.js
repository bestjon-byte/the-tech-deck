import { useSyncExternalStore } from 'react'

// ── 🏠 Which house are we in? ───────────────────────────────
// Two families can play on the same night. Every room belongs to a house, and
// "Newest game" and the TV only look at games in their own house.
//
// Nobody sets this up. The first phone to create a game starts a house, the
// room remembers it, and every phone or TV that comes in belongs to it from
// then on (HouseSync does that). Gone round to somebody else's? Joining their
// game moves you, or tap "Not here?" on the home screen.
//
// A house is { id, name }: name = whoever started it ("Jon" → "Jon's house").
const KEY = 'tech-deck-house'
const watchers = new Set()
let house = read()

function read() {
  try {
    const h = JSON.parse(localStorage.getItem(KEY))
    return h?.id ? h : null
  } catch { return null }
}

export const getHouse = () => house

export function saveHouse(next) {
  if (next?.id === house?.id) return
  house = next ? { id: next.id, name: next.name } : null
  try {
    if (house) localStorage.setItem(KEY, JSON.stringify(house))
    else localStorage.removeItem(KEY)
  } catch { /* private mode: it lasts until the page closes */ }
  watchers.forEach((f) => f())
}

// My house, or a brand new one if I haven't got one yet.
export function houseFor(name) {
  if (!house) saveHouse({ id: Math.random().toString(36).slice(2, 10), name })
  return house
}

const watch = (f) => { watchers.add(f); return () => watchers.delete(f) }
export const useHouse = () => useSyncExternalStore(watch, getHouse)
