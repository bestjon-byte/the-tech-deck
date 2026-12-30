// ── ⏸️ Pausing a game ───────────────────────────────────────
// Storage `paused` = null, or { by, at } while someone's popped out. Anyone can
// pause and anyone can start it again. While it's paused:
//   • PauseScreen covers every phone (and the TV), so nobody can make a move
//   • clocks stop (lib/gameClock.js)
//   • useInCharge() says no to every phone, so bots and automatic moves wait too
import { useLayoutEffect } from 'react'
import { useStorage, useMutation } from '../liveblocks.config'
import { setClockPaused } from '../lib/gameClock'

export const usePaused = () => useStorage((root) => root.paused ?? null)

export function usePauseActions(me) {
  const pause = useMutation(({ storage }) => {
    if (storage.get('gameStarted') && !storage.get('paused')) storage.set('paused', { by: me, at: Date.now() })
  }, [me])
  const resume = useMutation(({ storage }) => { storage.set('paused', null) }, [])
  return { pause, resume }
}

// Mounted once per screen: keeps this device's clock in step with the pause.
export function useClockPause(paused) {
  useLayoutEffect(() => {
    setClockPaused(paused)
    return () => setClockPaused(false)
  }, [paused])
}
