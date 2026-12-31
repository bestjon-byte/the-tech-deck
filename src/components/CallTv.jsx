import { useState, useEffect } from 'react'
import { useOthers } from '../liveblocks.config'
import { callTv } from '../lib/noticeboard'
import { useHouse } from '../lib/house'

// "📺 Bring the TV here": nobody should have to type a code with a TV remote.
// It asks (through the noticeboard) and the telly comes to this room by itself.
export default function CallTv({ roomCode, me }) {
  const tvOn = useOthers((all) => all.some((o) => o.presence.tv))
  const house = useHouse()
  const [asked, setAsked] = useState(0)
  const [noReply, setNoReply] = useState(false)
  useEffect(() => {
    if (!asked) return
    const t = setTimeout(() => setNoReply(true), 10000)
    return () => clearTimeout(t)
  }, [asked])
  if (!house) return null // only for a moment, till the room tells us (HouseSync)
  if (tvOn) return <p className="lobby-sub tv-hint">📺 The TV is on!</p>
  return (
    <div className="call-tv">
      <button className="call-tv-btn" disabled={asked > 0 && !noReply} onClick={() => { callTv(roomCode, me, house); setNoReply(false); setAsked(asked + 1) }}>
        {asked > 0 && !noReply ? '📺 Calling the TV…' : '📺 Bring the TV here'}
      </button>
      <p className="lobby-sub tv-hint">{noReply ? <>No answer! Open <b>{location.host}/tv</b> on it, press 🔀 and pick <b>{roomCode}</b></> : <>First time? Open <b>{location.host}/tv</b> on the TV</>}</p>
    </div>
  )
}
