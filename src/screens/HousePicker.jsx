import { useState } from 'react'
import { getHouse, saveHouse, makeHouse } from '../lib/house'
import { pinHouse, useHouses } from '../lib/noticeboard'

// 🏠 Join a house, or make one (see lib/house.js). `onDone` = this phone's got its house.
export default function HousePicker({ me, onDone }) {
  const houses = useHouses() // null while it's looking
  const mine = getHouse()
  const [name, setName] = useState(null) // null = not making one
  const wanted = name?.trim() ?? ''
  const taken = houses?.find((h) => h.name.toLowerCase() === wanted.toLowerCase())
  const pick = (h) => { saveHouse(h); onDone() }
  const make = () => {
    if (!wanted || taken) return
    pinHouse(makeHouse(wanted), me)
    onDone()
  }

  if (name != null) {
    return (
      <div className="join-form house-picker">
        <p>Whose house is it?</p>
        <input className="code-input name-input" maxLength={12} value={name} aria-label="Whose house is it?" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && make()} autoFocus />
        {taken
          ? <><p>There's already a {taken.name}'s house. Is that yours?</p><button className="big-btn join-btn" onClick={() => pick(taken)}>Join {taken.name}'s house</button></>
          : <button className="big-btn create-btn" disabled={!wanted} onClick={make}>Make {wanted || '…'}'s house</button>}
        <button className="big-btn back-btn" onClick={() => setName(null)}>Back</button>
      </div>
    )
  }
  return (
    <div className="join-form house-picker">
      <h2>Which house are you in?</h2>
      <p>Everyone playing together picks the same one.</p>
      {houses?.map((h) => (
        <button key={h.id} className="latest-room house-btn" onClick={() => pick(h)}>
          <b>🏠 {h.name}'s house</b>
          <span className="latest-room-by">{h.id === mine?.id ? "You're in this one" : h.game ? `${h.game.by} made a game ${h.game.ago}` : `Last used ${h.ago}`}</span>
        </button>
      ))}
      {!houses && <p>Looking for houses…</p>}
      <button className={`big-btn ${houses?.length ? 'rejoin-btn' : 'create-btn'}`} onClick={() => setName(me)}>➕ Make a new house</button>
      {mine && <button className="big-btn back-btn" onClick={onDone}>Back</button>}
    </div>
  )
}
