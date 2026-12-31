import { useSyncExternalStore } from 'react'
import { loadJson, saveJson, save } from './store'

// ── 🏠 Which house are we in? ───────────────────────────────
// Two families can play on the same night. Every room belongs to a house, and
// "Newest game" and the TV only look at games in their own house.
//
// Somebody makes a house on purpose, and everyone else picks it off a list
// (screens/HousePicker.jsx). Before you've done that there's no Create Game. It
// used to make houses by itself, and one family ended up in several.
//
// The room remembers its house, so typing in a code from somewhere else moves you
// there (HouseSync). "Change house" on the home screen brings the list back.
//
// A house is { id, name }: name = whose it is ("Jon" → "Jon's house").
const KEY = 'tech-deck-my-house'
save('tech-deck-house', null) // the ones that made themselves
const watchers = new Set()
const saved = loadJson(KEY)
let house = saved?.id ? saved : null

export const getHouse = () => house

export function saveHouse(next) {
  if (next?.id === house?.id) return
  house = next ? { id: next.id, name: next.name } : null
  saveJson(KEY, house)
  watchers.forEach((f) => f())
}

export function makeHouse(name) {
  saveHouse({ id: Math.random().toString(36).slice(2, 10), name })
  return house
}

const watch = (f) => { watchers.add(f); return () => watchers.delete(f) }
export const useHouse = () => useSyncExternalStore(watch, getHouse)
