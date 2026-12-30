import { useState, useSyncExternalStore } from 'react'
import { useRoom, useStatus } from '../liveblocks.config'

// ── 💾 Has the server got this room yet? ────────────────────
// A brand-new room only exists on the host's phone until it's been saved. Deal
// before that and a dropped signal can lose the lot, so Start waits for this.
// Once it's true it stays true (later moves are safe: Liveblocks resends them).
export function useRoomSaved() {
  const room = useRoom()
  const status = useStatus()
  const storage = useSyncExternalStore(room.events.storageStatus.subscribe, room.getStorageStatus)
  const [saved, setSaved] = useState(false)
  if (!saved && status === 'connected' && storage === 'synchronized') setSaved(true)
  return saved
}
