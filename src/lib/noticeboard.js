// ── 📌 The noticeboard: "who made the newest game?" ─────────
// Every game room is private (you need its code), so phones can't see each
// other's rooms. Each house (lib/house.js) has a noticeboard: ONE extra
// Liveblocks room its phones and TV can open. When someone taps Create Game,
// their phone pins the new code there ({ code, by, at }); the Join screen reads
// it and offers a one-tap Join. Last write wins, which is exactly what we want.
// 📺 It's also how a phone calls the telly over: `tv` = the same kind of note,
// pinned by the "Bring the TV here" button (components/CallTv.jsx).
//
// The list of houses to pick from is on the front door: one shared room, with one
// note per house: { house: its name, by, at } + `code` once it's had a game.
import { useEffect, useState } from 'react'
import { client } from '../liveblocks.config'

const FRONT_DOOR = 'windy-houses'
const KEEP_FOR_MS = 12 * 60 * 60 * 1000 // hide codes older than 12 hours — that game's long gone
const FORGET_MS = 60 * 24 * 60 * 60 * 1000 // take a house off the list after 60 days with no games (making a game puts it back)
const GIVE_UP_MS = 20000 // bad signal: stop trying to pin after 20s

const boardOf = (houseId) => `windy-house-${houseId}`
const openBoard = (id) => client.enterRoom(id, { initialPresence: {}, initialStorage: {} })
const isOld = (note, now) => !note?.code || now - note.at > KEEP_FOR_MS

// Pin a freshly created room code. Fire-and-forget: the host goes to the lobby
// straight away while this sends in the background, then lets go of the room.
export function pinNewRoom(code, by, house) {
  const note = { code, by, at: Date.now() }
  pin(boardOf(house.id), (root) => root.set('latest', note))
  pinFrontDoor(house, note)
}
// A house somebody's just made, so everyone else can pick it.
export const pinHouse = (house, by) => pinFrontDoor(house, { by, at: Date.now() })
const pinFrontDoor = (house, note) => pin(FRONT_DOOR, (root) => {
  // Clear away the long-forgotten ones while we're here.
  for (const [id, old] of Object.entries(root.toJSON())) if (note.at - old.at > FORGET_MS) root.delete(id)
  root.set(house.id, { ...note, house: house.name })
})
export const callTv = (code, by, house) => pin(boardOf(house.id), (root) => root.set('tv', { code, by, at: Date.now() }))

function pin(board, write) {
  try {
    const { room, leave } = openBoard(board)
    let done = false
    const finish = () => { if (!done) { done = true; unsub?.(); clearTimeout(timer); leave() } }
    const timer = setTimeout(finish, GIVE_UP_MS)
    let unsub = null
    room.getStorage().then(({ root }) => {
      if (done) return
      write(root)
      // Only let go once the server has it, or the pin is lost.
      if (room.getStorageStatus() === 'synchronized') return finish()
      unsub = room.events.storageStatus.subscribe((status) => { if (status === 'synchronized') finish() })
    }).catch(finish)
  } catch { /* the noticeboard is a nice-to-have — never block creating a game */ }
}

// Everything on a board, live — or null until it's loaded (or there's no board).
function useBoard(id) {
  const [board, setBoard] = useState(null)
  useEffect(() => {
    if (!id) return
    let off = () => {}
    let gone = false
    const { room, leave } = openBoard(id)
    room.getStorage().then(({ root }) => {
      if (gone) return
      const show = () => setBoard({ id, notes: root.toJSON() })
      show()
      off = room.subscribe(root, show)
    }).catch(() => {})
    return () => { gone = true; off(); leave() }
  }, [id])
  return board?.id === id ? board.notes : null // never last house's notes
}

// My house's board: { latest, tv }
export const useNoticeboard = (house) => useBoard(house ? boardOf(house.id) : null)

// Every house, last used first: [{ id, name, ago, game }], or null while it's loading.
// `game` = its newest one, { code, by, ago }, if it's from tonight.
export function useHouses() {
  const board = useBoard(FRONT_DOOR)
  const now = useNow()
  return board && Object.entries(board)
    .filter(([, note]) => now - note.at < FORGET_MS)
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id, note]) => {
      const ago = timeAgo(now - note.at)
      return { id, name: note.house, ago, game: isOld(note, now) ? null : { code: note.code, by: note.by, ago } }
    })
}

// A pinned game as { code, by, at, ago } — or null if it's too old (or hasn't loaded yet).
export function useRecent(note) {
  const now = useNow()
  return isOld(note, now) ? null : { ...note, ago: timeAgo(now - note.at) }
}

function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { // keep "5 min ago" fresh
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  return now
}

// "just now" / "5 min ago" / "2 hours ago"
function timeAgo(ms) {
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}
