// ── 👑 Who's the host? ──────────────────────────────────────
// Whoever made the room. Their phone remembers that (lib/identity.js), so they're
// still the host after a reload or a Rejoin. Every phone says whether it's the host
// in its presence; if there's been no host here for a while, anyone can take over.
import { useState, useEffect } from 'react'
import { useOthers } from '../liveblocks.config'

const MISSING_MS = 5000

export function useHostMissing(isHost) {
  const none = useOthers((all) => !all.some((o) => o.presence.host)) && !isHost
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    if (!none) return
    const t = setTimeout(() => setMissing(true), MISSING_MS)
    return () => { clearTimeout(t); setMissing(false) }
  }, [none])
  return none && missing
}
