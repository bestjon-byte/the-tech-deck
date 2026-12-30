import { useState } from 'react'
import { useErrorListener, useRoom } from '../liveblocks.config'

// 🚪 Liveblocks won't let us in, and it won't try again by itself. Without this
// you'd sit in an empty lobby wondering where everyone is.
const ROOM_FULL = 4005 // 10 connections, and the TV is one of them

export default function RoomTrouble({ roomCode, onLeave }) {
  const room = useRoom()
  const [code, setCode] = useState(null)
  useErrorListener((err) => {
    // We hear about every room here, noticeboards too. Only this one matters.
    if (err.context?.type === 'ROOM_CONNECTION_ERROR' && err.context.roomId === room.id) setCode(err.context.code)
  })
  if (code === null) return null
  const full = code === ROOM_FULL
  return (
    <div className="pause-screen" role="alertdialog" aria-modal="true" aria-label={full ? 'Room full' : "Can't connect"}>
      <div className="pause-icon">{full ? '🚪' : '📡'}</div>
      <h2>{full ? `${roomCode} is full` : `Can't get into ${roomCode}`}</h2>
      <p className="lobby-sub">
        {full
          ? 'A room holds 10, and the TV counts as one. Close any spare tabs or old phones, then try again.'
          : `The server said no (error ${code}). If this happens in every room, the free monthly allowance may have run out.`}
      </p>
      <button className="big-btn create-btn" autoFocus onClick={() => { setCode(null); room.reconnect() }}>Try again</button>
      <button className="big-btn back-btn" onClick={onLeave}>Leave</button>
    </div>
  )
}
