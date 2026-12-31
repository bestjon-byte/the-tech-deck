// ── 🔊 How loud is that? ────────────────────────────────────
// The laugh-o-meter's sums, kept apart from the microphones (laughMeter.js) so
// they can be tested.
//
// Each phone measures how much louder the room is than ITS OWN normal, so a noisy
// pub and a quiet kitchen both work, and so do a good microphone and a muffled one.
// A page's score is its loudest whole SECOND, so one clap or a dropped phone
// doesn't beat a proper laugh.

export const TICK_MS = 50
const WINDOW = 1000 / TICK_MS // samples in the loudest second
const IGNORE_MS = 500 // the phone's own page-turn noise

// How many dB above normal counts as 0 and as 100. Sounds near a phone: somebody
// reading out is about 25 over, a good laugh 40, the whole room roaring 46. More
// than about 55 is as loud as an iPhone can hear. The curve keeps the top hard to reach.
const NOTHING = 8
const OUTRAGEOUS = 54
const CURVE = 1.5
// No real room is quieter than this. Without it, a microphone that's nearly silent
// while it warms up makes "normal" impossibly quiet, and then everything's 100.
const QUIETEST = -70

const score = (x) => Math.round(100 * Math.max(0, Math.min(1, x)) ** CURVE)

export function createMeter() {
  let floor = null // how loud the room normally is (dB)
  let recent = [], best = null, skip = 0, level = 0
  const now = () => ({ level: score(level), best: best == null ? null : score(best) }) // best = null: not heard a whole second yet
  return {
    newPage() { recent = []; best = null; skip = IGNORE_MS / TICK_MS },
    push(rms) {
      const db = 20 * Math.log10(rms)
      if (!(db > -100)) return now() // dead silence: the microphone isn't really on yet
      const quiet = Math.max(db, QUIETEST)
      // Drops to a quiet moment quickly, creeps up very slowly.
      floor = floor == null ? quiet : floor + (quiet - floor) * (quiet < floor ? 0.2 : 0.001)
      level = (db - floor - NOTHING) / (OUTRAGEOUS - NOTHING)
      if (skip > 0) { skip--; return now() }
      recent.push(Math.max(0, Math.min(1, level)))
      if (recent.length > WINDOW) recent.shift()
      if (recent.length === WINDOW) best = Math.max(best ?? 0, recent.reduce((a, b) => a + b, 0) / WINDOW)
      return now()
    },
  }
}

// Lots of phones' readings → one score: the middle one. So a phone next to the
// loudest person (or somebody screaming into theirs) can't swing it by itself.
export function together(levels) {
  if (!levels.length) return 0
  const l = [...levels].sort((a, b) => a - b)
  const mid = l.length >> 1
  return Math.round(l.length % 2 ? l[mid] : (l[mid - 1] + l[mid]) / 2)
}
