import { useState, useEffect } from 'react'
import { useBank, bankToBring, isBroke, setBank, FRESH_BANK } from '../lib/bank'
import { getLastRoom } from '../lib/identity'
import { useNoticeboard, useFrontDoor, useRecent } from '../lib/noticeboard'
import { useHouse, saveHouse } from '../lib/house'

// The home screen: Create a game, Join a game by code, or Rejoin the last one.
export default function LandingScreen({ playerName, onChangeName, onCreate, onJoin }) {
  const [joinCode, setJoinCode] = useState('')
  const [showJoin, setShowJoin] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(playerName)
  const lastRoom = getLastRoom()
  const house = useHouse()

  function saveName() {
    const trimmed = nameDraft.trim()
    if (trimmed) onChangeName(trimmed)
    setEditingName(false)
  }

  return (
    <div className="landing">
      <div className="landing-logo">🃏</div>
      <h1>The Tech Deck</h1>
      {editingName ? (
        <div className="join-form">
          <input
            className="code-input name-input"
            maxLength={12}
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveName()
              if (e.key === 'Escape') { setNameDraft(playerName); setEditingName(false) }
            }}
            autoFocus
          />
          <button className="big-btn create-btn" onClick={saveName} disabled={!nameDraft.trim()}>
            Save name
          </button>
        </div>
      ) : (
        <p className="landing-sub">
          Hey {playerName}! Ready to play?{' '}
          <button className="name-edit-btn" onClick={() => { setNameDraft(playerName); setEditingName(true) }} aria-label="Edit name">✏️</button>
        </p>
      )}
      <BankPill />

      {!showJoin ? (
        <div className="landing-buttons">
          <button className="big-btn create-btn" onClick={onCreate}>Create Game</button>
          <button className="big-btn join-btn" onClick={() => setShowJoin(true)}>Join Game</button>
          {lastRoom && (
            <button className="big-btn rejoin-btn" onClick={() => onJoin(lastRoom)}>
              Rejoin {lastRoom}
            </button>
          )}
        </div>
      ) : (
        <div className="join-form">
          {house ? <HouseGame house={house} me={playerName} onJoin={onJoin} /> : <AnyHouseGames me={playerName} onJoin={onJoin} />}
          <p>Enter the 4-letter room code</p>
          <input
            className="code-input"
            maxLength={4}
            placeholder="ABCD"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            autoFocus
          />
          <div className="join-form-buttons">
            <button className="big-btn join-btn" onClick={() => onJoin(joinCode)} disabled={joinCode.length !== 4}>
              Join
            </button>
            <button className="big-btn back-btn" onClick={() => setShowJoin(false)}>Back</button>
          </div>
        </div>
      )}

      {house && <HouseTag house={house} me={playerName} />}
      <p className="version-tag">Updated {BUILT_AT} · v{import.meta.env.VITE_APP_VERSION}</p>
    </div>
  )
}

// 📌 The newest game in this house, one tap to join.
function HouseGame({ house, me, onJoin }) {
  const latest = useRecent(useNoticeboard(house)?.latest)
  return latest && <GameNote note={latest} label="📌 Newest game" me={me} onJoin={onJoin} />
}

// This phone hasn't played in a house yet, so it can't tell which game is yours.
function AnyHouseGames({ me, onJoin }) {
  return useFrontDoor().map((note) => <GameNote key={note.code} note={note} label={`🏠 ${note.house}'s house`} me={me} onJoin={onJoin} />)
}

function GameNote({ note, label, me, onJoin }) {
  return (
    <button className="latest-room" onClick={() => onJoin(note.code)}>
      <span className="latest-room-label">{label}</span>
      <span className="latest-room-code">{note.code}</span>
      <span className="latest-room-by">made by {note.by === me ? 'you' : note.by} · {note.ago}</span>
    </button>
  )
}

// 🏠 Which house this phone's in, and the way out if you're somewhere else tonight.
function HouseTag({ house, me }) {
  return (
    <p className="house-tag">
      🏠 {house.name === me ? 'Your' : `${house.name}'s`} house
      <button onClick={() => saveHouse(null)}>Not here?</button>
    </p>
  )
}

// When this version was built, in the phone's own time zone (e.g. "18 Oct, 14:05")
const BUILT_AT = new Date(import.meta.env.VITE_BUILD_TIME).toLocaleString('en-GB', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
})

// 💰 Your poker chips, saved on this phone.
function BankPill() {
  const bank = useBank() // re-render when it changes
  if (bank === null) return <p className="bank-pill">💰 You start with {FRESH_BANK.toLocaleString()} poker chips</p>
  if (isBroke()) return <p className="bank-pill broke">💸 Bust! Fresh {FRESH_BANK.toLocaleString()} chips next game</p>
  return (
    <div className="bank-row">
      <p className="bank-pill">💰 Your chips: <b>{bankToBring().toLocaleString()}</b></p>
      {bank !== FRESH_BANK && <ResetBank />}
    </div>
  )
}

// Start again on 1,000. Two taps, and only on this phone (that's where chips live).
function ResetBank() {
  const [sure, setSure] = useState(false)
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 3000)
    return () => clearTimeout(t)
  }, [sure])
  return (
    <button className={`bank-reset${sure ? ' sure' : ''}`} onClick={() => (sure ? setBank(FRESH_BANK) : setSure(true))}>
      {sure ? 'Sure? Tap again' : `↺ Reset to ${FRESH_BANK.toLocaleString()}`}
    </button>
  )
}
