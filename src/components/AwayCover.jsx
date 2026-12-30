import { useEffect, useState } from 'react'
import { useMutation, useStorage } from '../liveblocks.config'
import { useMove } from '../engine/moves'
import { useInCharge } from '../engine/inCharge'
import { useOnline } from '../engine/players'
import { startCover, stopCover, waitingFor } from '../engine/cover'
import { isOver } from '../engine/spectate'

const NOTICE_MS = 6000 // a phone that's just blinked gets this long to come back
const THINK_MS = 1600
const NOBODY = []

// 📵 It's Sam's go and Sam's phone has gone: offer to play for them, then do it
// (engine/cover.js). Mounted once, in GameHost.
export default function AwayCover({ me, game }) {
  const order = useStorage((root) => root.playerOrder) ?? NOBODY
  const who = useStorage((root) => (game.moveFor && !root.paused && !isOver(game, root) ? waitingFor(game, root) : null))
  const covered = useStorage((root) => !!root.cover?.[who])
  const coveringMe = useStorage((root) => !!root.cover?.[me])
  const isBot = useStorage((root) => !!root.bots?.[who])
  const online = useOnline(me)
  const iMove = useInCharge(me, order[0], order)
  const away = !!who && !isBot && order.includes(who) && !online.has(who)

  // I'm here, so nobody needs to play for me.
  const back = useMove(stopCover)
  useEffect(() => { if (coveringMe) back(me) }, [coveringMe, back, me])

  const move = useMutation(({ storage }, name) => {
    if (storage.get('cover')?.get(name)) game.moveFor(storage, name)
  }, [game])
  useEffect(() => {
    if (!away || !covered || !iMove) return
    const t = setInterval(() => move(who), THINK_MS)
    return () => clearInterval(t)
  }, [away, covered, iMove, who, move])

  if (!away || !order.includes(me)) return null
  if (covered) return <div className="away-cover">🤖 Playing for {who} until they're back</div>
  return <Offer key={who} who={who} />
}

function Offer({ who }) {
  const [gone, setGone] = useState(false)
  const start = useMove(startCover)
  useEffect(() => {
    const t = setTimeout(() => setGone(true), NOTICE_MS)
    return () => clearTimeout(t)
  }, [])
  if (!gone) return null
  return (
    <div className="away-cover" role="status">
      <span>📵 {who}'s phone is away</span>
      <button onClick={() => start(who)}>Play for {who}</button>
    </div>
  )
}
