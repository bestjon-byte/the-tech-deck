// ── 📌 The noticeboard: "who made the newest game?" ─────────
// Every game room is private (you need its code), so phones can't see each
// other's rooms. The noticeboard is ONE extra Liveblocks room that every phone
// can open. When someone taps Create Game, their phone pins the new code there
// ({ code, by, at }); the Join screen reads it and offers a one-tap Join.
// Last write wins, which is exactly what we want: the newest game is on top.
// 📺 It's also how a phone calls the telly over: `tv` = the same kind of note,
// pinned by the "Bring the TV here" button (components/CallTv.jsx).
import { useEffect, useState } from 'react'
import { client } from '../liveblocks.config'

const ROOM_ID = 'windy-noticeboard'
const KEEP_FOR_MS = 12 * 60 * 60 * 1000 // hide codes older than 12 hours — that game's long gone
const GIVE_UP_MS = 20000 // bad signal: stop trying to pin after 20s

function openBoard() {
  return client.enterRoom(ROOM_ID, { initialPresence: {}, initialStorage: {} })
}

// Pin a freshly created room code. Fire-and-forget: the host goes to the lobby
// straight away while this sends in the background, then lets go of the room.
export const pinNewRoom = (code, by) => pin('latest', code, by)
export const callTv = (code, by) => pin('tv', code, by)

function pin(key, code, by) {
  try {
    const { room, leave } = openBoard()
    let done = false
    const finish = () => { if (!done) { done = true; unsub?.(); clearTimeout(timer); leave() } }
    const timer = setTimeout(finish, GIVE_UP_MS)
    let unsub = null
    room.getStorage().then(({ root }) => {
      if (done) return
      root.set(key, { code, by, at: Date.now() })
      // Only let go once the server has it, or the pin is lost.
      if (room.getStorageStatus() === 'synchronized') return finish()
      unsub = room.events.storageStatus.subscribe((status) => { if (status === 'synchronized') finish() })
    }).catch(finish)
  } catch { /* the noticeboard is a nice-to-have — never block creating a game */ }
}

// Everything on the board, live: { latest, tv } — or null until it's loaded.
export function useNoticeboard() {
  const [board, setBoard] = useState(null)
  useEffect(() => {
    let off = () => {}
    let gone = false
    const { room, leave } = openBoard()
    room.getStorage().then(({ root }) => {
      if (gone) return
      const read = () => setBoard({ latest: root.get('latest') ?? null, tv: root.get('tv') ?? null })
      read()
      off = room.subscribe(root, read)
    }).catch(() => {})
    return () => { gone = true; off(); leave() }
  }, [])
  return board
}

// The newest pinned game ({ code, by, at, ago }) — or null if there isn't a
// recent one (or it hasn't loaded yet).
export const useLatestRoom = () => useRecent(useNoticeboard()?.latest)

export function useRecent(note) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { // keep "5 min ago" fresh
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  if (!note?.code || now - note.at > KEEP_FOR_MS) return null
  return { ...note, ago: timeAgo(now - note.at) }
}

// "just now" / "5 min ago" / "2 hours ago"
function timeAgo(ms) {
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  return `${hours} hour${hours === 1 ? '' : 's'} ago`
}
