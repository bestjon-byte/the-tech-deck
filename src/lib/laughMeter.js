// ── 🎤 The laugh-o-meter's microphones ──────────────────────
// While Scribble Whispers' show is on, every phone that's said yes listens to the
// room and works out how LOUD each page got (loudness.js does the sums). With only
// one phone, whoever held it had an unfair advantage. Nothing is ever recorded or
// sent anywhere: the sound is turned into one number (0–100) and thrown away.
import { useState, useEffect, useRef, useCallback } from 'react'
import { useBroadcastEvent, useEventListener } from '../liveblocks.config'
import { clockPaused } from './gameClock'
import { createMeter, together, TICK_MS } from './loudness'

const TELL_MS = 250 // how often each phone sends its needle to the others
const SAVE_MS = 400 // how often the page's best is saved
const STALE_MS = 1500 // a phone we've not heard from for this long has stopped
const WAKE_MS = 1500 // how long a microphone gets to start

// Said yes once → the next round's show turns it back on by itself.
let saidYes = false

// This phone's microphone. `page` = "book:step"; onBest(level) saves it.
export function useLaughMic({ page, onBest, onStart, onStop }) {
  const [state, setState] = useState('off') // off | asking | on | blocked
  const [level, setLevel] = useState(0)
  const send = useBroadcastEvent()
  const kit = useRef(null)
  const here = useRef(false) // still on the screen?
  const latest = useRef(null)
  useEffect(() => { latest.current = { onBest, onStart, onStop, send } })

  const stop = useCallback(() => {
    const k = kit.current
    kit.current = null
    if (!k) return
    clearInterval(k.timer)
    k.stream.getTracks().forEach((t) => t.stop())
    k.ctx.close().catch(() => {})
  }, [])

  const start = useCallback(async () => {
    if (kit.current) return
    setState('asking')
    let ctx = null, stream = null
    const giveUp = (why) => {
      stream?.getTracks().forEach((t) => t.stop())
      ctx?.close().catch(() => {})
      setState(why)
    }
    try {
      // Made straight away, while it still counts as "because they tapped".
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      // No clean-up, please: phones try to turn laughter down.
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      // Without a tap an iPhone may never wake it up (and never say so).
      if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, WAKE_MS))])
      if (!here.current || kit.current || ctx.state !== 'running') return giveUp(kit.current ? 'on' : 'off')
      const ear = ctx.createAnalyser()
      ear.fftSize = 2048
      ctx.createMediaStreamSource(stream).connect(ear)
      const buf = new Float32Array(ear.fftSize)
      const meter = createMeter()
      let told = 0, saved = 0
      const k = { ctx, stream, meter, savedBest: null }
      k.timer = setInterval(() => {
        if (clockPaused()) return
        ear.getFloatTimeDomainData(buf)
        let sum = 0
        for (const x of buf) sum += x * x
        const now = Date.now()
        const m = meter.push(Math.sqrt(sum / buf.length))
        if (now - told >= TELL_MS) {
          told = now
          setLevel(m.level)
          latest.current.send({ type: 'noise', level: m.level })
        }
        // Even a 0 is saved: "I was listening and nobody laughed" has to count.
        if (now - saved >= SAVE_MS && m.best != null && (k.savedBest == null || m.best > k.savedBest)) { saved = now; k.savedBest = m.best; latest.current.onBest(m.best) }
      }, TICK_MS)
      // A phone call or another app can take the microphone away.
      stream.getTracks().forEach((t) => { t.onended = () => { stop(); setState('off'); latest.current.onStop() } })
      kit.current = k
      saidYes = true
      setState('on')
      latest.current.onStart()
    } catch {
      giveUp('blocked')
    }
  }, [stop])

  useEffect(() => { if (kit.current) { kit.current.meter.newPage(); kit.current.savedBest = null } }, [page])
  useEffect(() => {
    here.current = true
    latest.current.onStop() // reloaded? Then we're not listening any more, whatever the room thinks
    const t = saidYes ? setTimeout(start, 0) : null
    return () => { here.current = false; clearTimeout(t); stop() }
  }, [start, stop])
  return { state, level, start }
}

// The needle, live: every listening phone's level, put together. `mine` = this
// phone's own level, if it's listening. (The TV only hears the others.)
export function useNoise(mine = null) {
  const heard = useRef(new Map())
  const [others, setOthers] = useState([])
  useEventListener(({ event, connectionId }) => { if (event?.type === 'noise') heard.current.set(connectionId, { level: event.level, at: Date.now() }) })
  useEffect(() => {
    const t = setInterval(() => {
      for (const [id, h] of heard.current) if (Date.now() - h.at > STALE_MS) heard.current.delete(id)
      const next = [...heard.current.values()].map((h) => h.level)
      setOthers((was) => (was.join() === next.join() ? was : next))
    }, TELL_MS)
    return () => clearInterval(t)
  }, [])
  return together(mine == null ? others : [...others, mine])
}
