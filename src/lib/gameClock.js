// ── ⏱️ The game clock (it stops when the game's paused) ─────
// Every countdown is counted on each phone. Use gameNow() / useElapsed() for
// them, never Date.now(), or your clock will carry on running through a pause.
import { useState, useEffect } from 'react'

let pausedAt = null // when this phone saw the pause start
let lost = 0 // ms spent paused so far

export const gameNow = () => (pausedAt ?? Date.now()) - lost
export const clockPaused = () => pausedAt != null
export function setClockPaused(on) {
  if (on && pausedAt == null) pausedAt = Date.now()
  if (!on && pausedAt != null) { lost += Date.now() - pausedAt; pausedAt = null }
}

// Whole seconds since this component appeared, not counting pauses (remount it to restart).
export function useElapsed() {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const t0 = gameNow()
    const id = setInterval(() => setElapsed(Math.floor((gameNow() - t0) / 1000)), 250)
    return () => clearInterval(id)
  }, [])
  return elapsed
}
