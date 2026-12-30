import { CARS } from './cars'
import { PLANES } from './planes'
import { FISH } from './fish'
import { SWEETS } from './sweets'

// Real photos (from Wikimedia Commons, fetched by scripts/pack-photos.py):
// photos-<pack id>.json → { "Card name": { file, author, license, source } }.
// A card with no photo just shows its emoji.
const PHOTOS = Object.fromEntries(
  Object.entries(import.meta.glob('./photos-*.json', { eager: true, import: 'default' }))
    .map(([path, map]) => [path.match(/photos-(.+)\.json$/)[1], map]),
)

// ── The Stat Attack packs ──────────────────────────────────
// Turns each pack's one-line-per-card text into card objects:
//   { n, code, name, flag, year, pic, photo, fact, stats: { speed: 261, zero60: 2.4, … } }
// `photo` is { file, author, license, source } or undefined. A year of "-"
// (the fish don't have one) is NaN and isn't shown.
// A stat of "never" is stored as null and always loses (the Peel P50 can't
// reach 60 mph!). Cards are referred to by their number `n` (0, 1, 2…) in
// shared storage, so piles stay tiny.

function parse(pack) {
  const own = pack.stats.filter((s) => !(pack.yearIsStat && s.id === 'year'))
  const cards = pack.lines.trim().split('\n').map((line, n) => {
    const [name, flag, year, pic, ...rest] = line.split('|').map((x) => x.trim())
    const fact = rest[own.length] ?? ''
    const stats = {}
    own.forEach((s, i) => {
      const raw = rest[i]
      stats[s.id] = raw === 'never' ? null : Number(raw)
    })
    if (pack.yearIsStat) stats.year = Number(year)
    // A1…A8, B1…B8 — like the numbers in the corner of a real pack
    const code = `${String.fromCharCode(65 + Math.floor(n / 8))}${(n % 8) + 1}`
    const photo = PHOTOS[pack.id]?.[name]
    return { n, code, name, flag, year: Number(year), pic, photo, fact, stats }
  })
  return { ...pack, cards }
}

// Add a new pack here (and nowhere else in the game code) — see docs/stat-attack-packs.md
export const PACK_LIST = [CARS, PLANES, FISH, SWEETS].map(parse)
export const PACKS = Object.fromEntries(PACK_LIST.map((p) => [p.id, p]))
export const getPack = (id) => PACKS[id] ?? PACKS.cars
export const statOf = (pack, id) => pack.stats.find((s) => s.id === id)

// Bigger = better, whichever way round the stat goes ("never" always loses).
export function strength(stat, value) {
  if (value == null || Number.isNaN(value)) return -Infinity
  return stat.better === 'low' ? -value : value
}

// How good is this card's stat compared with the whole pack? 0 = worst, 1 = best.
// (The bots use this to choose; it's worked out once per pack.)
const rankCache = new Map()
export function percentile(pack, statId, value) {
  const key = `${pack.id}:${statId}`
  if (!rankCache.has(key)) {
    const st = statOf(pack, statId)
    rankCache.set(key, pack.cards.map((c) => strength(st, c.stats[statId])))
  }
  const all = rankCache.get(key)
  const mine = strength(statOf(pack, statId), value)
  const beaten = all.filter((v) => v < mine).length
  return beaten / Math.max(1, all.length - 1)
}

// 2500000 → "£2,500,000", 0.16 → "0.16", 1969 → "1969", null → "Never!"
export function showValue(stat, value) {
  if (value == null) return stat.never ?? '—'
  if (stat.plain) return String(value)
  const num = value.toLocaleString('en-GB', { maximumFractionDigits: 2 })
  return stat.unit === '£' ? `£${num}` : num
}

// The unit to print after the number ('' for prices and years).
export const unitOf = (stat, value) => (value == null || stat.unit === '£' ? '' : stat.unit)
