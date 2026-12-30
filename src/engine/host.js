// ── 👑 Who's the host? ──────────────────────────────────────
// Whoever made the room. Storage `host` is their phone's ID (lib/identity.js), so
// they're still the host after a reload or a Rejoin. If they've been gone for a
// while anyone can take over, and then THEY'RE the host: there's only ever one.
import { useState, useEffect } from 'react'
import { useOthers, useStorage, useMutation } from '../liveblocks.config'
import { PHONE } from '../lib/identity'
import { fillRoom } from '../lib/roomStorage'

const MISSING_MS = 5000

// `madeIt` = this phone made the room (only matters until the room has loaded).
export function useIsHost(madeIt) {
  const host = useStorage((root) => root.host ?? null)
  return host ? host === PHONE : madeIt
}

export function useTakeOver() {
  return useMutation(({ storage }) => {
    fillRoom(storage) // whoever made the room might have vanished before it was set up
    storage.set('host', PHONE)
  }, [])
}

export function useHostMissing(isHost) {
  const host = useStorage((root) => root.host ?? null)
  const loaded = useStorage(() => true) ?? false
  const none = useOthers((all) => !all.some((o) => o.presence.phone && o.presence.phone === host)) && loaded && !isHost
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    if (!none) return
    const t = setTimeout(() => setMissing(true), MISSING_MS)
    return () => { clearTimeout(t); setMissing(false) }
  }, [none])
  return none && missing
}
