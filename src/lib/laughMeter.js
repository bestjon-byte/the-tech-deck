// ── 🔊 The laugh-o-meter ────────────────────────────────────
// One phone listens to the room with its microphone while Scribble Whispers'
// show is on, and works out how LOUD each page got. Nothing is ever recorded or
// sent anywhere: the sound is turned into one number (0–100) and thrown away.
//
// It measures how much louder than normal the room is, so a noisy pub and a quiet
// kitchen both work. A page's score is its loudest whole SECOND, so one clap or a
// dropped phone doesn't beat a proper laugh.
import { useState, useEffect, useRef, useCallback } from 'react'
import { useBroadcastEvent, useEventListener } from '../liveblocks.config'
import { clockPaused } from './gameClock'

const TICK_MS = 50
const WINDOW = 1000 / TICK_MS // samples in the loudest second
const IGNORE_MS = 500 // the phone's own page-turn noise
const TELL_MS = 150 // how often the needle moves on everyone's screen
const SAVE_MS = 400 // how often the page's best is saved

// The sums, kept apart from the microphone so they can be tested.
export function createMeter() {
  let floor = null // how loud the room normally is (dB)
  let recent = [], best = 0, skip = 0
  return {
    newPage() { recent = []; best = 0; skip = IGNORE_MS / TICK_MS },
    push(rms) {
      const db = 20 * Math.log10(Math.max(rms, 0.00001))
      // Drops to a quiet moment quickly, creeps up very slowly.
      floor = floor == null ? db : floor + (db - floor) * (db < floor ? 0.2 : 0.001)
      const level = Math.max(0, Math.min(100, ((db - floor - 6) / 34) * 100))
      if (skip > 0) { skip--; return { level, best } }
      recent.push(level)
      if (recent.length > WINDOW) recent.shift()
      if (recent.length === WINDOW) best = Math.max(best, recent.reduce((a, b) => a + b, 0) / WINDOW)
      return { level, best }
    },
  }
}

// The phone with the microphone. `page` = "book:step"; onBest(level) saves it.
export function useLaughMic({ page, onBest, onStart, onStop }) {
  const [state, setState] = useState('off') // off | asking | on | blocked
  const [level, setLevel] = useState(0)
  const send = useBroadcastEvent()
  const kit = useRef(null)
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
    let ctx = null
    try {
      // Made straight away, while it still counts as "because they tapped".
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      // No clean-up, please: phones try to turn laughter down.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      if (ctx.state === 'suspended') await ctx.resume()
      const ear = ctx.createAnalyser()
      ear.fftSize = 2048
      ctx.createMediaStreamSource(stream).connect(ear)
      const buf = new Float32Array(ear.fftSize)
      const meter = createMeter()
      let told = 0, saved = 0, savedBest = 0
      const k = { ctx, stream, meter, resetSaved: () => { savedBest = 0 } }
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
          latest.current.send({ type: 'noise', level: Math.round(m.level) })
        }
        if (now - saved >= SAVE_MS && m.best >= savedBest + 1) { saved = now; savedBest = m.best; latest.current.onBest(m.best) }
      }, TICK_MS)
      // A phone call or another app can take the microphone away.
      stream.getTracks().forEach((t) => { t.onended = () => { stop(); setState('off'); latest.current.onStop() } })
      kit.current = k
      setState('on')
      latest.current.onStart()
    } catch {
      ctx?.close().catch(() => {})
      setState('blocked')
    }
  }, [stop])

  useEffect(() => { kit.current?.meter.newPage(); kit.current?.resetSaved() }, [page])
  useEffect(() => stop, [stop])
  return { state, level, start }
}

// Everyone else (and the TV): the needle, live from the phone that's listening.
export function useNoise() {
  const [level, setLevel] = useState(0)
  useEventListener(({ event }) => { if (event?.type === 'noise') setLevel(event.level) })
  return level
}
