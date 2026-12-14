// ── 🎙️ Read things out loud ─────────────────────────────────
// Uses the phone's own text-to-speech (no downloads), with a British voice
// if the phone has one (iPhones have "Daniel"). Silent when muted (🔇).
//   speak('Scotland\'s national animal is the… blank!')
// iPhones only allow speech after a tap, so the first tap "unlocks" it.

import { isMuted } from './sfx'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
let voice = null

function pickVoice() {
  if (!synth) return null
  const all = synth.getVoices()
  const gb = all.filter((v) => /en[-_]GB/i.test(v.lang))
  voice = gb.find((v) => /daniel|arthur|oliver|male/i.test(v.name)) ?? gb[0] ?? all.find((v) => /^en/i.test(v.lang)) ?? null
  return voice
}

if (synth) {
  pickVoice()
  synth.addEventListener?.('voiceschanged', pickVoice)
  const unlock = () => {
    try { synth.speak(new SpeechSynthesisUtterance('')) } catch { /* old phone */ }
    window.removeEventListener('touchend', unlock)
    window.removeEventListener('click', unlock)
  }
  window.addEventListener('touchend', unlock)
  window.addEventListener('click', unlock)
}

export function speak(text, { rate = 1, pitch = 1 } = {}) {
  if (!synth || isMuted() || !text) return
  try {
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    const v = voice ?? pickVoice()
    if (v) u.voice = v
    u.lang = v?.lang ?? 'en-GB'
    u.rate = rate
    u.pitch = pitch
    synth.speak(u)
  } catch { /* no speech on this phone — never mind */ }
}

export function stopSpeaking() {
  try { synth?.cancel() } catch { /* fine */ }
}
