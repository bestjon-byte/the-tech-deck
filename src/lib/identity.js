import { load, save } from './store'

// ── Who am I + which room? ─────────────────────────────────
// The player's name and last room are remembered on this phone, so nobody has
// to retype them.
export const getSavedName = () => load('windy-player-name', '')
export const saveName = (name) => save('windy-player-name', name)
export const getLastRoom = () => load('windy-last-room', '')
export const saveLastRoom = (code) => save('windy-last-room', code)

// The room this phone made, so a reload or a Rejoin still sets it up properly.
export const getMyRoom = () => load('windy-my-room', '')
export const saveMyRoom = (code) => save('windy-my-room', code)

// A random ID for this phone. Names can clash; this can't. It's how we tell "Jon's
// phone reconnecting" from "somebody else called Jon", and which phone is the host.
export const PHONE = load('tech-deck-phone') ?? Math.random().toString(36).slice(2, 12)
save('tech-deck-phone', PHONE)

// Make a random 4-letter room code. We skip I and O so they don't get mixed
// up with the numbers 1 and 0.
export function makeRoomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  return Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('')
}
