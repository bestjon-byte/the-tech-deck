import { lazy, Suspense, useState, useEffect } from 'react'
import './styles/index.css'
import { RoomProvider, useStorage, useMutation, useOthers, useUpdateMyPresence } from './liveblocks.config'
import { useBank, bankToBring, banksInRoom } from './lib/bank'
import { newRoomStorage, NO_STORAGE } from './lib/roomStorage'
import { getSavedName, saveName, saveLastRoom, getMyRoom, saveMyRoom, makeRoomCode, PHONE } from './lib/identity'
import { pinNewRoom } from './lib/noticeboard'
import { houseFor } from './lib/house'
import { getGame } from './games/registry'
import { resetTable } from './engine/table'
import { readPlayerOrder } from './engine/turns'
import { namesOf, seatProblem } from './engine/players'
import { useIsHost, useTakeOver } from './engine/host'
import { GameContext } from './components/GameContext'
import ErrorBoundary from './components/ErrorBoundary'
import ConnectionBanner from './components/ConnectionBanner'
import NameClash from './components/NameClash'
import HouseSync from './components/HouseSync'
import RoomTrouble from './components/RoomTrouble'
import { useKeepAwake } from './lib/keepAwake'
import { readBotNames, useBots } from './engine/bots'
import HowToPlay from './components/HowToPlay'
import FXLayer from './components/FXLayer'
import PauseScreen from './components/PauseScreen'
import AwayCover from './components/AwayCover'
import { StakesKeeper } from './components/Stakes'
import Spectate from './components/Spectate'
import { setSoundOnTv } from './lib/sfx'
import { resetStakes, currentUnit } from './engine/stakes'
import NameScreen from './screens/NameScreen'
import LandingScreen from './screens/LandingScreen'
import Lobby from './screens/Lobby'
import { isTvPage } from './tv/isTvPage'

const TvApp = lazy(() => import('./tv/TvApp')) // phones never need it

// Picks which game board to show, based on the game mode stored in the room,
// and gives every board a "How to play" pop-up (opened by the ? in the TopBar).
// It also hands the end-of-game screen the "Play again" / "Choose game" actions
// (host only) through context, so no board has to wire them up.
// Adding a game to the registry makes it playable here with no changes.
function GameHost({ playerName, roomCode, isHost, onLeave, onExitToLobby }) {
  const gameMode = useStorage((root) => root.gameMode ?? 'freeplay')
  const gameStarted = useStorage((root) => root.gameStarted)
  const others = useOthers()
  const [helpOpen, setHelpOpen] = useState(false)
  // 📺 The TV's here and its sound works → it does the talking (lib/sfx.js).
  const tvSound = others.some((o) => o.presence.tv && o.presence.sound)
  useEffect(() => {
    setSoundOnTv(tvSound)
    return () => setSoundOnTv(false)
  }, [tvSound])
  useKeepAwake() // stop the screen locking (and dropping the connection) mid-game
  const game = getGame(gameMode)
  const Board = game.Board
  const takeOver = useTakeOver()

  // 🤖 Computer players play again too, in the games that have them.
  const people = [playerName, ...namesOf(others, playerName)]
  const bots = Object.keys(useBots())
  const playAgainProblem = seatProblem(game, people.length + (game.bots ? bots.length : 0))

  // Re-deal the same game for everyone (used by "Play again").
  const playAgain = useMutation(({ storage }) => {
    const g = getGame(storage.get('gameMode'))
    const here = [playerName, ...namesOf(others, playerName), ...(g.bots ? readBotNames(storage) : [])]
    if (seatProblem(g, here.length)) return
    // Keep everyone in the same seats as last game (someone rejoining mustn't
    // shuffle the table); anybody new sits at the end.
    const lastOrder = readPlayerOrder(storage)
    const ids = [...lastOrder.filter((p) => here.includes(p)), ...here.filter((p) => !lastOrder.includes(p))]
    const count = storage.get('lastDealCount') ?? 5
    resetTable(storage)
    resetStakes(storage, g.stakes ? currentUnit(storage) : 0) // same stake as last game, fresh payout
    g.setup({ storage, playerIds: ids, count, banks: banksInRoom(playerName, others), options: storage.get('gameOptions') ?? {}, host: playerName })
  }, [playerName, others])

  // Send everyone back to the lobby so the host can pick a different game
  // (from the winner screen, or halfway through from Leave or the ⏸️ pause screen).
  const chooseGame = useMutation(({ storage }) => {
    storage.set('paused', null)
    storage.set('gameStarted', false)
  }, [])

  // When the game is ended (gameStarted → false), every player returns to the lobby.
  useEffect(() => {
    if (gameStarted === false) onExitToLobby()
  }, [gameStarted, onExitToLobby])

  return (
    <GameContext.Provider value={{ myId: playerName, roomCode, onLeave, game, isHost, openHelp: () => setHelpOpen(true), playAgain, playAgainProblem, chooseGame, takeOver }}>
      <Board playerName={playerName} />
      <FXLayer myId={playerName} />
      <StakesKeeper myId={playerName} game={game} />
      {game.kind !== 'talk' && game.spectate !== false && <Spectate myId={playerName} game={game} />}
      <AwayCover me={playerName} game={game} />
      <PauseScreen roomCode={roomCode} />
      <HowToPlay game={game} open={helpOpen} onClose={() => setHelpOpen(false)} />
    </GameContext.Provider>
  )
}

// Keeps this phone's bank in its presence, so the room always knows it.
function BankPresence() {
  const bank = useBank()
  const updateMyPresence = useUpdateMyPresence()
  useEffect(() => { updateMyPresence({ bank: bankToBring() }) }, [bank, updateMyPresence])
  return null
}

// Everything inside a room: the lobby, or the game.
function Room({ roomCode, playerName, madeIt, onChangeName, onLeave }) {
  const [screen, setScreen] = useState('lobby')
  const isHost = useIsHost(madeIt)
  const shared = { roomCode, playerName, isHost, onLeave }
  return (
    <>
      <ConnectionBanner />
      <BankPresence />
      <HouseSync hostName={isHost ? playerName : null} />
      <RoomTrouble roomCode={roomCode} onLeave={onLeave} />
      <NameClash playerName={playerName} onChangeName={onChangeName} onLeave={onLeave}>
        {screen === 'lobby'
          ? <Lobby {...shared} onChangeName={onChangeName} onStart={() => setScreen('game')} />
          : <GameHost {...shared} onExitToLobby={() => setScreen('lobby')} />}
      </NameClash>
    </>
  )
}

// ── Root app ──────────────────────────────────────────────
// Just routes between the screens. All the game smarts live in games/ and
// engine/. The flow is: name → landing → room (lobby ⇄ game).
function App() {
  const [playerName, setPlayerName] = useState(getSavedName)
  const [roomCode, setRoomCode] = useState('') // '' = on the home screen

  function handleCreate() {
    const code = makeRoomCode()
    saveLastRoom(code)
    saveMyRoom(code)
    pinNewRoom(code, playerName, houseFor(playerName)) // 📌 so the Join screen can offer it to everyone in this house
    setRoomCode(code)
  }

  function handleJoin(code) {
    saveLastRoom(code)
    setRoomCode(code)
  }

  // Remember a new name on this phone (NameClash tells the room about it).
  function handleChangeName(name) {
    const trimmed = name.trim()
    if (!trimmed) return
    saveName(trimmed)
    setPlayerName(trimmed)
  }

  if (!playerName) {
    return <NameScreen onDone={(name) => setPlayerName(name)} />
  }

  if (!roomCode) {
    return <LandingScreen playerName={playerName} onChangeName={handleChangeName} onCreate={handleCreate} onJoin={handleJoin} />
  }

  const madeIt = roomCode === getMyRoom()
  return (
    <RoomProvider
      id={`windy-${roomCode}`}
      initialPresence={{ playerId: playerName, phone: PHONE, bank: bankToBring() }}
      initialStorage={madeIt ? () => newRoomStorage(PHONE) : NO_STORAGE}
    >
      <Room roomCode={roomCode} playerName={playerName} madeIt={madeIt} onChangeName={handleChangeName} onLeave={() => setRoomCode('')} />
    </RoomProvider>
  )
}

// The same website is also the 📺 TV screen, at /tv (or /?tv).
export default function Root() {
  return <ErrorBoundary>{isTvPage() ? <Suspense fallback={null}><TvApp /></Suspense> : <App />}</ErrorBoundary>
}
