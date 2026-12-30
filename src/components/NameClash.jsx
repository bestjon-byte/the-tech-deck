import { useState, useEffect } from 'react'
import { useOthers, useSelf, useStorage, useUpdateMyPresence } from '../liveblocks.config'
import { namesOf, sameName } from '../engine/players'
import { PHONE } from '../lib/identity'

// Your name is your seat: two Jons would share one hand. So if somebody else here
// is already using yours, you pick another before you're let in. A phone that's
// reconnecting doesn't count (same phone), and whoever got here first keeps it.
export default function NameClash({ playerName, onChangeName, onLeave, children }) {
  const myConnection = useSelf((me) => me.connectionId) ?? 0
  const others = useOthers()
  const botNames = useStorage((root) => Object.keys(root.bots ?? {}).join('|')) ?? ''
  const bots = botNames ? botNames.split('|') : []
  const clash = bots.some((b) => sameName(b, playerName)) || others.some((o) =>
    o.presence.playerId && sameName(o.presence.playerId, playerName) && o.presence.phone !== PHONE && o.connectionId < myConnection)

  // Until it's sorted, this phone isn't a player.
  const updateMyPresence = useUpdateMyPresence()
  useEffect(() => { updateMyPresence({ playerId: clash ? null : playerName }) }, [clash, playerName, updateMyPresence])

  const [name, setName] = useState('')
  if (!clash) return children
  const picked = name.trim()
  const taken = [playerName, ...bots, ...namesOf(others)].some((n) => sameName(n, picked))
  return (
    <form className="lobby" onSubmit={(e) => { e.preventDefault(); if (picked && !taken) onChangeName(picked) }}>
      <div className="landing-logo">👯</div>
      <h2>There's already a {playerName} here</h2>
      <p className="lobby-sub">Pick another name, so you don't end up sharing cards.</p>
      <input className="code-input name-input" maxLength={12} placeholder="Another name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <button className="big-btn create-btn" disabled={!picked || taken}>{picked && taken ? 'That one\'s taken too' : `Join as ${picked || '…'}`}</button>
      <button type="button" className="big-btn back-btn" onClick={onLeave}>Leave</button>
    </form>
  )
}
