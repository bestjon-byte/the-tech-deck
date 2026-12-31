// ── 📺 Does the TV give anything away? ──────────────────────
// Plays every game. After every move it makes a copy of the room where every SECRET
// is scrambled (hands, votes, the Imposter, who wrote what…) and checks publicView()
// comes out exactly the same. If the TV could see a secret, the two would differ.
// New game? Add it to SECRETS here, and to play.js.
//   TV_SAMPLES=file.json npx vitest run tv-spoilers    saves a sample of every moment
import { writeFileSync } from 'node:fs'
import process from 'node:process'
import { afterAll, describe, expect, test } from 'vitest'
import { publicView } from '../../src/tv/publicView'
import { PHRASES } from '../../src/games/gobble/phrases'
import { shuffle } from '../../src/lib/cards'
import { GAMES, NAMES, deal, pick, plain, play, rnd } from './play'

const junk = () => `SECRET${rnd(1e9)}`
const keys = (o, pre) => Object.keys(o).filter((k) => k.startsWith(pre))

// Deal a set of face-down places out again: same number of cards in each.
function reshuffle(places) {
  const all = shuffle(places.flatMap(([get]) => get()))
  for (const [get, set] of places) set(all.splice(0, get().length))
}
const place = (o, k) => [() => o[k] ?? [], (v) => { o[k] = v }]
const hands = (r, skip = []) => r.playerOrder.filter((p) => !skip.includes(p)).map((p) => place(r.hands, p))
const cardSecrets = (r) => reshuffle([...hands(r), place(r, 'deck')])

const SECRETS = {
  freeplay: cardSecrets, gofish: cardSecrets, crazy8s: cardSecrets, blackjack: cardSecrets, snap: cardSecrets, oldmaid: cardSecrets,
  sevens: cardSecrets, knockout: cardSecrets, bigtwo: cardSecrets,
  shithead: (r) => reshuffle([...hands(r), place(r, 'deck'), ...Object.keys(r.shed.faceDown).map((p) => place(r.shed.faceDown, p))]),
  poker(r) {
    const pk = r.poker
    const open = pk.phase === 'runout' ? pk.inHand.filter((p) => !pk.folded.includes(p)) : []
    reshuffle([...hands(r, open), place(r, 'deck')])
  },
  statattack: (r) => reshuffle([...keys(r.statAttack, 'pile:').map((k) => place(r.statAttack, k)), ...[]]),
  imposter(r) {
    const s = r.imposter
    if (s.phase === 'result' || s.phase === 'over') return
    if (s.phase === 'guess') { s.word = junk(); s.twin = junk(); return }
    const q = s.settings.mode === 'questions'
    s.imposter = pick(s.speakOrder.filter((p) => p !== s.imposter)); s.lastImposter = s.imposter
    s.twin = junk(); s.hint = junk(); s.used = [junk()]; s.counts = { [s.imposter]: 9 }
    if (!(q && s.phase === 'vote')) s.word = junk()
    if (s.phase === 'reveal') for (const k of keys(s, 'ans:')) s[k] = junk()
    for (const k of keys(s, 'vote:')) s[k] = pick(s.speakOrder)
  },
  dial(r) {
    const s = r.dial
    if (!['clue', 'guess'].includes(s.phase)) return
    s.target = 200 + rnd(99); s.choices = [rnd(9), rnd(9)]
    for (const k of keys(s, 'g:')) s[k] = 200 + rnd(99)
  },
  scribble(r) {
    const s = r.scribble
    for (const k of keys(s, 'e:')) {
      const [, b, st] = k.split(':').map(Number)
      if (s.phase === 'scores' || s.phase === 'over' || (s.phase === 'show' && (b < s.show.book || (b === s.show.book && st <= s.show.upto)))) continue
      if ('text' in s[k]) s[k].text = junk()
      if (s.phase === 'play' && st === s.step) continue // drawings being done now are meant to be on the TV
      if ('ink' in s[k]) s[k].ink = junk()
    }
  },
  joshage(r) {
    const s = r.joshage
    if (s.queue) s.queue = [junk()]
    for (const k of [...keys(s, 't:'), ...keys(s, 'pr:')]) s[k] = [junk()]
    if (!['lie', 'vote'].includes(s.phase)) return
    s.item = { ...s.item, answer: junk(), alts: [junk()], fibs: [junk()], idx: 999 }
    for (const k of keys(s, 'lie:')) s[k] = junk()
    if (s.phase === 'vote') {
      const tags = shuffle(s.opts.map(({ id, kind, by }) => ({ id, kind, by })))
      s.opts = shuffle(s.opts.map((o, i) => ({ text: o.text, ...tags[i] })))
      for (const k of keys(s, 'pick:')) s[k] = pick(s.opts).id
    }
  },
  gobble: () => {}, // the nonsense IS the phrase number, so this one's checked by looking for the answer (below)
  note(r) {
    const s = r.note
    for (const k of keys(s, 'tray:')) s[k] = [junk()]
    if (s.phase === 'write') for (const k of keys(s, 'note:')) s[k] = { ids: [1], words: [junk()] }
    if (!['show', 'vote'].includes(s.phase) || s.reel.length < 2) return
    for (const k of keys(s, 'vote:')) s[k] = pick(s.reel)
    // Same notes in the same order, but written by different people.
    const notes = s.reel.map((a) => s[`note:${a}`]), who = shuffle(s.order).slice(0, s.reel.length)
    for (const k of keys(s, 'note:')) delete s[k]
    s.reel = who
    who.forEach((a, i) => { s[`note:${a}`] = notes[i] })
  },
}

const samples = {}

// Checks one moment, and returns what the TV would show.
function look(id, st) {
  const root = plain(st)
  const before = JSON.stringify(publicView(root))
  const other = structuredClone(root)
  SECRETS[id](other)
  const view = JSON.parse(before)
  if (JSON.stringify(publicView(other)) !== before) expect(publicView(other), `${id} (${view.stage.kind}) gives a secret away`).toEqual(view)
  if (/SECRET\d|undefined|NaN/.test(before)) expect(before, `${id}: junk on the TV`).toBe('')
  if (id === 'gobble' && root.gobble.phase === 'play') expect(before.includes(PHRASES[root.gobble.phrase].real), 'gobble shows the answer').toBe(false)
  const label = `${id}:${view.over ? 'over' : view.stage.kind}`
  if (!samples[label] || Math.random() < 0.15) samples[label] = root
  return view
}

const scores = (seats) => seats.map((x) => [x.name, x.sub])
const REVEAL = { imposter: 'result', dial: 'reveal', joshage: 'reveal' } // the phases that start with a drumroll
const ROUNDS = 8 // of each game, with 3 to 6 players (or as many as it takes)

describe.each(GAMES.map((g) => [g.name, g]))('%s', (_, game) => {
  test('the TV shows no secrets, and holds the scores back until the reveal', () => {
    let last = 0
    for (let i = 0; i < ROUNDS; i++) {
      const n = Math.min(game.maxPlayers ?? 6, Math.max(game.minPlayers ?? 2, 3 + (i % 4)))
      const players = NAMES.slice(0, n)
      let was = null, lastPhase
      play(game, deal(game, players), players, (st) => {
        // Long games: every moment of the first bit, then a sample.
        if (last++ > 1500 && Math.random() > 0.05) { was = null; return }
        const now = look(game.id, st)
        // A big reveal has to start with the scores as they were the moment before.
        const phase = REVEAL[game.id] && st.get(game.id).get('phase')
        const revealed = phase === REVEAL[game.id] && phase !== lastPhase
        lastPhase = phase
        if (was && revealed) {
          expect(now.hold, `${game.name}: the scores give the reveal away`).toBeGreaterThan(0)
          expect(scores(now.before)).toEqual(scores(was.seats))
        }
        was = now
      })
    }
  })
})

afterAll(() => { if (process.env.TV_SAMPLES) writeFileSync(process.env.TV_SAMPLES, JSON.stringify(samples)) })
