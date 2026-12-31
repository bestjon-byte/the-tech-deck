import { createClient, LiveList, LiveObject } from '@liveblocks/client'
import { createRoomContext } from '@liveblocks/react'

// Public on purpose: every phone needs it, so it's in the website anyway. It lives
// here and not in Vercel's settings, so changing it is one edit. (The SECRET key,
// sk_…, must never go in the code.)
const PUBLIC_KEY = 'pk_prod_duC4OMiD8tkbPkHfydzG_bR35Jt9xqYD9Y5nGY2UBvr-KwSP1baEokGSMmBmEiIh'
// The old key (Oct–Dec 2026), on an account we can't find the login for. To go
// back, swap it in above:
//   pk_dev_p2J0cZ33HkQED2p0Me7L06n20nwVrQtAAlHAD_zyo4WVpXC0z89UJ_WMl0muvFIr

export const client = createClient({
  publicApiKey: PUBLIC_KEY,
  // Send moves after 16ms instead of the default 100ms — the fastest Liveblocks
  // allows. Every move reaches the other phones up to ~0.08s sooner.
  throttle: 16,
})

export const {
  RoomProvider,
  useStorage,
  useMutation,
  useOthers,
  useSelf,
  useUpdateMyPresence,
  useStatus,
  useSyncStatus,
  useBroadcastEvent,
  useEventListener,
  useErrorListener,
  useRoom,
} = createRoomContext(client)

export { LiveList, LiveObject }
