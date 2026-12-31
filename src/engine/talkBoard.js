// ── 🗣️ What every talking game's screen shares ──────────────
import { useEffect, useRef, useState } from 'react'
import { useStorage } from '../liveblocks.config'
import { hueOf } from '../lib/looks'
import { useInCharge } from './inCharge'
import { useOnline } from './players'

// Who's here and who's in charge.
//   iRun      this phone does the automatic moves and gets the skip / next buttons:
//             the host's, or the next online player's if theirs has gone
//   hostName  whose phone that is
//   hue(name) their colour
export function useTalk(me, host) {
  const seats = useStorage((root) => root.playerOrder) ?? []
  const online = useOnline(me)
  const iRun = useInCharge(me, host, seats)
  return {
    seats, online, iRun,
    hue: (name) => hueOf(name, seats.indexOf(name)),
    hostName: online.has(host) ? host : seats.find((p) => online.has(p)),
  }
}

// Which phase we've just come from, if this phone saw it change (else null). Big
// moments only play out if you were there: a phone opened late goes straight to the
// result. `key` is unique to this round and phase.
export function usePhaseChange(roundId, phase) {
  const key = `${roundId}:${phase}`
  const [last, setLast] = useState({ key, roundId, phase, from: null })
  if (last.key !== key) setLast({ key, roundId, phase, from: { phase: last.phase, sameRound: last.roundId === roundId } })
  return { key, from: last.key === key ? last.from : null }
}

// Run `fire` once, when `when` becomes true.
export function useOnce(when, fire) {
  const done = useRef(false)
  useEffect(() => {
    if (!when || done.current) return
    done.current = true
    fire()
  }, [when]) // eslint-disable-line react-hooks/exhaustive-deps -- once, with things as they are now
}
