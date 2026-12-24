import { useEffect, useSyncExternalStore } from 'react'
import { useBroadcastEvent, useEventListener, useOthers, useStatus } from '../liveblocks.config'

// ── 🖍️📺 Drawings, live on the TV ───────────────────────────
// While a TV's in the room, each phone that's drawing sends it the NEW bits of
// line, ~8 times a second. These are Liveblocks "events": they're shown and
// forgotten, never saved (the finished drawing still goes in storage on Done).
//
// An event is { type: 'ink', by, key, n, bits: [[i, keep, tail], …] }:
//   key — which round + step it's for,  n — how many strokes there are now
//   stroke i = its first `keep` characters, plus `tail`
// Lines and a name, that's ALL. Never put the words being drawn in here: every
// screen in the room receives events, and one of them's the telly.
const SEND_MS = 120

export function inkBits(was, now) {
  const bits = []
  now.forEach((s, i) => {
    const old = was[i] ?? ''
    if (s !== old) { const keep = s.startsWith(old) ? old.length : 0; bits.push([i, keep, s.slice(keep)]) }
  })
  return bits
}
export function addBits(have, n, bits) {
  const out = have.slice(0, n)
  for (const [i, keep, tail] of bits) if (keep <= (out[i] ?? '').length) out[i] = (out[i] ?? '').slice(0, keep) + tail
  return out
}

// Phone: `getInk()` gives the drawing so far, as stored ("stroke;stroke;…").
export function useSendInk(by, key, getInk) {
  const send = useBroadcastEvent()
  const status = useStatus()
  // Which TVs are here. A new one (or one that's reconnected) needs the whole drawing.
  const tvs = useOthers((all) => all.filter((o) => o.presence.tv).map((o) => o.connectionId).join())
  useEffect(() => {
    if (!tvs || status !== 'connected') return
    let sent = []
    const id = setInterval(() => {
      const now = (getInk() ?? '').split(';').filter(Boolean)
      const bits = inkBits(sent, now)
      if (!bits.length && now.length === sent.length) return
      send({ type: 'ink', by, key, n: now.length, bits })
      sent = now
    }, SEND_MS)
    return () => clearInterval(id)
  }, [tvs, status, by, key, getInk, send])
}

// TV: keep the newest drawing from each artist. Kept outside React so one
// wiggle redraws one picture, not the whole telly.
const drawings = new Map() // name → { key, strokes }
const watchers = new Set()
export function useReceiveInk() {
  useEventListener(({ event }) => {
    if (event?.type !== 'ink') return
    const old = drawings.get(event.by)
    drawings.set(event.by, { key: event.key, strokes: addBits(old?.key === event.key ? old.strokes : [], event.n, event.bits) })
    watchers.forEach((f) => f())
  })
}
const watch = (f) => { watchers.add(f); return () => watchers.delete(f) }
export function useLiveInk(by, key) {
  const d = useSyncExternalStore(watch, () => drawings.get(by))
  return d?.key === key ? d.strokes.filter(Boolean).join(';') : ''
}
