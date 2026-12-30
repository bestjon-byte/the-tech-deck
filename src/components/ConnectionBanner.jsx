import { useEffect, useState } from 'react'
import { useStatus, useSyncStatus } from '../liveblocks.config'

const SLOW_MS = 1500 // a normal move takes a fraction of a second

// A strip across the top that tells you when YOUR signal is the problem:
//   • "No signal": your phone lost its connection. Keep playing! Your moves are
//     saved on your phone and sent the moment you're back.
//   • "Sending…": you're connected, but your last move is taking a while to
//     reach everyone.
// When everything's fine it shows nothing at all. (Don't use useSyncStatus's `smooth`
// option for this: it keeps the strip up for a second after EVERY move, over the turn banner.)
export default function ConnectionBanner() {
  const status = useStatus()
  const sending = useSyncStatus() === 'synchronizing'

  if (status === 'reconnecting' || status === 'disconnected') {
    return <div className="connection-banner offline">📶 No signal — moves will send when you're back</div>
  }
  return status === 'connected' && sending ? <Sending /> : null
}

function Sending() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_MS)
    return () => clearTimeout(t)
  }, [])
  return slow ? <div className="connection-banner sending">⏳ Sending…</div> : null
}
