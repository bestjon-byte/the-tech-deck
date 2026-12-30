// ── 🎙️ Joshage's voice ──────────────────────────────────────
//
// Every line Joshage says is PRE-RECORDED (phone voices sound like a 2004
// sat-nav). The clips live in public/sounds/joshage/, named by a hash of the
// exact words, so changing a question just needs its clip made again:
//
//   node scripts/joshage-voice.mjs      (see the top of that file)
//
// A clip that's missing just stays quiet — it never breaks the game.

import { QUESTIONS } from '../words/joshageQuestions.js'
import { ABOUT_PROMPTS } from '../words/aboutQuestions.js'

export const VOICE_DIR = '/sounds/joshage'

// Fixed lines (several of a kind = one picked at random).
export const STOCK = {
  welcome: ["Welcome to Joshage! The game where lying is the whole point."],
  double: ["We're halfway! From now on, every point is doubled!"],
  bigFib: ["It's time for… the Big Fib! Triple points!"],
  houseFib: ["Ha! That was MY fib!", 'Gotcha! I made that one up.', 'That one was mine! Fooled you!'],
  nobody: ['Nobody found the truth! Shocking.'],
}

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const twoDigits = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ''))
// 1966 → "nineteen sixty-six", 1906 → "nineteen oh six", 2001 → "two thousand and one"
function year(y) {
  const hi = Math.floor(y / 100), lo = y % 100
  if (y >= 2000 && y < 2010) return `two thousand${lo ? ` and ${ONES[lo]}` : ''}`
  if (lo === 0) return `${twoDigits(hi)} hundred`
  return `${twoDigits(hi)} ${lo < 10 ? `oh ${ONES[lo]}` : twoDigits(lo)}`
}

const SAY = [
  [/_{2,}/g, '… blank …'],
  [/\b(1[0-9]{3}|20[0-2][0-9])\b/g, (m) => year(Number(m))],
  [/\bElizabeth II\b/g, 'Elizabeth the Second'],
  [/\bWar II\b/g, 'War Two'],
  [/\bHenry VIII\b/g, 'Henry the Eighth'],
  [/(\d+)\s?cm\b/g, '$1 centimetres'],
  [/\bmph\b/g, 'miles an hour'],
  [/(\d+)%/g, '$1 percent'],
  [/#/g, 'hash'],
  [/&/g, 'and'],
  [/\bSt\.? (?=[A-Z])/g, 'Saint '],
  [/\bLEGO\b/g, 'Lego'],
  [/\bUp Helly Aa\b/g, 'Up Helly Ah'],
  [/^Ae$/, 'Ay'],
  [/^l'oeuf$/i, 'lerf'],
  [/[“”"]/g, ''],
]
export function forSpeech(text) {
  let t = String(text ?? '')
  for (const [re, to] of SAY) t = t.replace(re, to)
  return t.replace(/\s*…\s*([.!?])/g, '$1').replace(/\s+/g, ' ').trim()
}

// "Sam hates" → "they hate". A new question with a new -s word? Add it here.
const THEY = Object.fromEntries(('hates pretends forgets tells owns likes spends loves makes talks wants breaks argues '
  + 'thinks loses misses wakes wins takes finds').split(' ').map((w) => [w, w.slice(0, -1)]))
THEY.does = 'do'

// "All about us" questions are said with "they" instead of the name (the name
// is on everyone's screen, and we can't record everyone's name).
export function aboutForSpeech(promptText) {
  const t = promptText
    .replace(/\{name\}'s/g, 'their')
    .replace(/\b(to|for|annoy|gives|attacked|drives) \{name\}(?! to\b)/g, '$1 them')
    .replace(/\{name\} is\b/g, 'they are')
    .replace(/\{name\} has\b/g, 'they have')
    .replace(/\{name\} (was|were)\b/g, 'they were')
    .replace(/\{name\} ((?:\w+ly |always |most |never )?)(\w+)\b/g, (_, how, verb) => `they ${how}${THEY[verb] ?? verb}`)
    .replace(/ but likes now/g, ' but like now')
    .replace(/ is\/was /g, ' is ')
  return forSpeech(t.charAt(0).toUpperCase() + t.slice(1))
}

export const questionLine = (q) => forSpeech(q.text)
export const truthLine = (answer) => `The truth is… ${forSpeech(answer)}!`

// FNV-1a: the same words always give the same file name.
export function clipName(text) {
  let h = 0x811c9dc5
  for (const ch of text) {
    h ^= ch.codePointAt(0)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}
export const clipUrl = (text) => `${VOICE_DIR}/${clipName(text)}.mp3`

// What to say for a question (by the item stored in the game).
export function questionClips(item, { q, total }) {
  const out = []
  if (q === 1) out.push(pick(STOCK.welcome))
  if (q >= total && total > 1) out.push(pick(STOCK.bigFib))
  else if (q > 1 && q === Math.ceil((total - 1) / 2) + 1 && total > 2) out.push(pick(STOCK.double))
  if (item?.subject) {
    const p = ABOUT_PROMPTS.find((x) => x.text.replaceAll('{name}', item.subject) === item.text)
    if (p) out.push(aboutForSpeech(p.text))
  } else if (item?.text) out.push(questionLine(item))
  return out.map(clipUrl)
}

export const truthClip = (item) => (item?.subject ? null : clipUrl(truthLine(item.answer)))
export const stockClip = (kind) => clipUrl(pick(STOCK[kind]))

const pick = (list) => list[Math.floor(Math.random() * list.length)]

// Every line there should be a clip for (used by scripts/joshage-voice.mjs).
export function allLines() {
  const lines = new Set(Object.values(STOCK).flat())
  for (const q of QUESTIONS) {
    lines.add(questionLine(q))
    lines.add(truthLine(q.answer))
  }
  for (const p of ABOUT_PROMPTS) lines.add(aboutForSpeech(p.text))
  return [...lines]
}
