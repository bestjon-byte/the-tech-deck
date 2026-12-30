// ── 📺 Does the TV give anything away? ──────────────────────
//   node scripts/tv-spoiler-check.mjs
// Plays every game with random moves. After every move it makes a copy of the
// room where every SECRET is scrambled (hands, votes, the Imposter, who wrote
// what…) and checks publicView() comes out exactly the same. If the TV could
// see a secret, the two would differ. New game? Add it to PLAY + SECRETS.
import { createServer } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'

const fake = readFileSync(new URL('./fake-liveblocks.js', import.meta.url), 'utf8')
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true },
  plugins: [{ name: 'fake', enforce: 'pre', load: (id) => (id.endsWith('src/liveblocks.config.js') ? fake : null) }],
})
const load = (p) => vite.ssrLoadModule(p)
const { publicView } = await load('/src/tv/publicView.js')
const { GAMES, optionsFor } = await load('/src/games/registry.js')
const { newRoomStorage } = await load('/src/lib/roomStorage.js')
const { LiveObject, plain } = await load('/src/liveblocks.config.js')
const R = {}
for (const f of ['imposter', 'dialItIn', 'scribble', 'joshage', 'gobbledygook', 'dodgyNote', 'poker', 'statAttack', 'blackJack', 'shithead', 'bigTwo']) R[f] = await load(`/src/games/rules/${f}.js`)
const { PHRASES } = await load('/src/games/words/gobblePhrases.js')

const rnd = (n) => Math.floor(Math.random() * n)
const pick = (a) => a[rnd(a.length)]
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }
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

let checks = 0, changed = 0
const phases = {}, samples = {}
function check(id, st) {
  const root = plain(st)
  const before = JSON.stringify(publicView(root))
  const other = structuredClone(root)
  SECRETS[id](other)
  if (JSON.stringify(other) !== JSON.stringify(root)) changed++
  const after = JSON.stringify(publicView(other))
  const v = JSON.parse(before)
  if (before !== after) { console.error(`❌ ${id} (${v.stage.kind}) LEAKS\n real: ${before}\n scrambled: ${after}`); process.exit(1) }
  if (/SECRET\d|undefined|NaN/.test(before)) { console.error(`❌ ${id}: junk in the view ${before}`); process.exit(1) }
  if (id === 'gobble' && root.gobble.phase === 'play' && before.includes(PHRASES[root.gobble.phrase].real)) { console.error('❌ gobble shows the answer'); process.exit(1) }
  const label = `${id}:${v.over ? 'over' : root[{ dial: 'dial', note: 'note' }[id] ?? { knockout: 'whist', shithead: 'shed', statattack: 'statAttack' }[id] ?? id]?.phase ?? v.stage.kind}`
  phases[label] = (phases[label] ?? 0) + 1
  if (!samples[label] || Math.random() < 0.15) samples[label] = root
  checks++
  return v
}
// A reveal must start with the scores exactly as they were the moment before.
function held(id, was, now) {
  const subs = (l) => JSON.stringify(l.map((x) => [x.name, x.sub]))
  if (!now.before || !now.hold || subs(now.before) !== subs(was.seats)) { console.error(`❌ ${id}: the scores give the reveal away`, subs(was.seats), subs(now.before ?? [])); process.exit(1) }
}

// Card games whose moves live in their boards: shove random cards about instead.
function shove(id, st, P) {
  const h = st.get('hands'), d = st.get('discardPile'), shed = id === 'shithead', w = st.get('whist')
  for (let i = 0; i < 400; i++) {
    const p = P[i % P.length], mine = h.get(p) ?? []
    st.set('currentTurn', p)
    check(id, st)
    if (!mine.length) { if (id !== 'shithead') break; st.get('shed').set('phase', 'play'); st.get('shed').set('finished', [...new Set([...st.get('shed').get('finished'), p])]); continue }
    const c = pick(mine)
    h.set(p, mine.filter((x) => x !== c))
    if (id === 'knockout') w.set('trick', [...(i % P.length ? w.get('trick') : []), { player: p, ...c }])
    else if (id === 'bigtwo') { st.get('bigTwo').set('currentTrick', [c]); st.get('bigTwo').set('trickType', R.bigTwo.identifyCombo([c])); st.get('bigTwo').set('leader', p) }
    else d.insert(c, shed ? d.length : 0)
    if (shed) st.get('shed').set('phase', 'play')
    if (id === 'snap') st.get('snap').set(`claim:${p}`, { match: d.get(0).id, ms: 300 + rnd(500) })
    if (id === 'gofish' && Math.random() < 0.2) st.get('books').set(p, [...(st.get('books').get(p) ?? []), 'K'])
  }
}

const some = (P, f) => { for (const p of P) if (Math.random() < 0.9) f(p) }
const PLAY = {
  imposter(st, P) {
    const m = R.imposter, s = () => plain(st.get('imposter'))
    while (s().phase !== 'over') {
      const r = s().round
      for (const p of P) { m.giveAnswer(st, p, `answer ${rnd(99)}`, r); m.markSeen(st, p, r); check('imposter', st) }
      m.startClues(st, r)
      while (s().phase === 'clues') { check('imposter', st); m.finishClue(st, r, s().turn, `clue${rnd(99)}`) }
      for (const p of P) { m.castVote(st, p, pick(P.filter((x) => x !== p)), r); check('imposter', st) }
      let was = check('imposter', st); m.countVotes(st, r)
      if (s().phase === 'guess') { was = check('imposter', st); m.makeGuess(st, s().imposter, pick(s().guessOptions), r) }
      held('imposter', was, check('imposter', st)); m.nextRound(st, r)
    }
    check('imposter', st)
  },
  dial(st, P) {
    const m = R.dialItIn, s = () => plain(st.get('dial'))
    while (s().phase !== 'over') {
      const { round, giver, choices } = s()
      check('dial', st); m.pickCard(st, giver, choices[0], round); check('dial', st); m.giveClue(st, giver, 'a cup of tea', round)
      for (const p of P) { m.lockGuess(st, p, rnd(101), round); check('dial', st) }
      const was = check('dial', st); m.reveal(st, round); held('dial', was, check('dial', st)); m.nextRound(st, round)
    }
    check('dial', st)
  },
  scribble(st, P) {
    const m = R.scribble, s = () => plain(st.get('scribble'))
    while (s().phase !== 'over') {
      const r = s().round
      while (s().phase === 'play') {
        const { step } = s()
        for (const p of P) { m.submitPage(st, p, step % 2 ? `${rnd(9)},1,${Array.from({ length: 40 }, () => rnd(300))}` : `a ${pick(['cat', 'bus', 'vicar'])} on a bike`, r, step); check('scribble', st) }
        m.nextStep(st, r, step)
      }
      while (s().phase === 'show') { check('scribble', st); const { book, upto } = s().show; m.setMic(st, P[0], r, true); m.setNoise(st, P[0], r, book, upto, rnd(101)); for (const p of P) m.reactPage(st, p, r, book, upto, pick(m.REACTIONS).id); check('scribble', st); m.showNext(st, r, book, upto) }
      check('scribble', st); m.nextRound(st, r)
    }
    check('scribble', st)
  },
  joshage(st, P) {
    const m = R.joshage, s = () => plain(st.get('joshage'))
    if (s().phase === 'truths') { for (const p of P) { m.submitTruths(st, p, s()[`pr:${p}`].map(() => `truth ${rnd(999)}`)); check('joshage', st) } m.startQuestions(st) }
    while (s().phase !== 'over') {
      const { q } = s()
      check('joshage', st)
      if (s().phase === 'pick') m.pickTopic(st, s().picker, s().choices[0], q)
      for (const p of m.liarsOf(s())) { m.submitLie(st, p, `my fib ${rnd(999)}`, q); check('joshage', st) }
      m.startVote(st, q)
      for (const p of m.votersOf(s())) { m.castPick(st, p, pick(s().opts).id, q); m.toggleLike(st, p, pick(s().opts).id, q); check('joshage', st) }
      const was = check('joshage', st); m.reveal(st, q); held('joshage', was, check('joshage', st)); m.nextQuestion(st, q)
    }
    check('joshage', st)
  },
  gobble(st, P) {
    const m = R.gobbledygook, s = () => plain(st.get('gobble'))
    while (s().phase !== 'over') {
      const { n, judge } = s()
      check('gobble', st); if (rnd(2)) m.giveHint(st, judge, n); check('gobble', st)
      m.award(st, judge, pick(P.filter((p) => p !== judge)), n); check('gobble', st); m.nextPhrase(st, n)
    }
    check('gobble', st)
  },
  note(st, P) {
    const m = R.dodgyNote, s = () => plain(st.get('note'))
    while (s().phase !== 'over') {
      const r = s().round
      check('note', st)
      some(P, (p) => { m.submitNote(st, p, Array.from({ length: 4 + rnd(9) }, () => rnd(60)), r); check('note', st) })
      m.startShow(st, r)
      while (s().phase === 'show') { check('note', st); m.showNext(st, r, s().upto) }
      for (const p of P) { m.castVote(st, p, pick(s().reel.filter((a) => a !== p)) ?? '', r); check('note', st) }
      m.countVotes(st, r); check('note', st); m.nextRound(st, r)
    }
    check('note', st)
  },
  poker(st) {
    const m = R.poker
    for (let i = 0; i < 600; i++) {
      const pk = plain(st.get('poker')), id = st.get('currentTurn')
      check('poker', st)
      if (pk.phase === 'gameOver') return
      if (pk.phase === 'handOver') m.nextHand(st, pk.handNo)
      else if (pk.phase === 'runout') m.runoutStep(st, pk.handNo, pk.board.length)
      else {
        const o = m.optionsFor(pk, id), x = Math.random()
        m.doAction(st, x < 0.12 && o.toCall > 0 ? { id, kind: 'fold' } : x < 0.3 ? { id, kind: 'raise', amount: x < 0.2 ? o.maxTo : o.minTo } : { id, kind: o.toCall > 0 ? 'call' : 'check' })
      }
    }
  },
  statattack(st) {
    const m = R.statAttack
    for (let i = 0; i < 40 && st.get('statAttack').get('phase') !== 'over'; i++) {
      const s = plain(st.get('statAttack'))
      check('statattack', st); m.pickStat(st, s.chooser, pick(STATS[s.pack]), s.round); check('statattack', st); m.finishRound(st, s.round)
    }
    check('statattack', st)
  },
}
const { PACK_LIST } = await load('/src/games/packs/index.js')
const STATS = Object.fromEntries(PACK_LIST.map((p) => [p.id, p.stats.map((x) => x.id)]))

const NAMES = ['Joshua', 'Jon', 'Sam', 'Grandma', 'Kate', 'Ben']
const until = Date.now() + 20000 // about 20 seconds is hundreds of games
let games = 0
for (let g = 0; g < 40 && Date.now() < until; g++) {
  for (const game of GAMES) {
    const P = NAMES.slice(0, Math.min(game.maxPlayers ?? 6, Math.max(game.minPlayers ?? 2, 3 + (g % 4))))
    const st = new LiveObject(newRoomStorage())
    const opts = Object.fromEntries((game.options ?? []).map((o) => [o.id, pick(o.choices).value]))
    const options = game.options ? optionsFor(game, opts) : undefined
    st.set('gameMode', game.id)
    game.setup({ storage: st, playerIds: P, count: 7, banks: {}, options, host: P[0] })
    st.set('gameStarted', true)
    if (PLAY[game.id]) PLAY[game.id](st, P)
    else shove(game.id, st, P)
    games++
  }
}
console.log(`✅ ${games} games, ${checks.toLocaleString()} moments checked (${changed.toLocaleString()} had secrets to scramble): the TV gives nothing away`)
console.log(Object.entries(phases).map(([k, n]) => `${k} ${n}`).join(' · '))
if (process.env.TV_SAMPLES) writeFileSync(process.env.TV_SAMPLES, JSON.stringify(samples))
await vite.close()
process.exit(0)
