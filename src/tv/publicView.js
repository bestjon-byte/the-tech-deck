// ── 📺 What the TV is allowed to know ───────────────────────
//
// The TV sits in the middle of the room where EVERYBODY can see it, so it must
// never give anything away. The room's storage holds every secret (hands,
// votes, the Imposter…), so the TV never draws from it directly. It only gets
// what publicView(root) hands over — and that COPIES OUT the public bits one
// by one. Anything not mentioned here simply can't reach the screen.
//
// THE RULE for adding to this file: only things every player can already see
// on their OWN phone right now. "How many cards" is fine, "which cards" isn't.
// "Sam has voted" is fine, "who for" isn't, until the reveal.
//
// scripts/tv-spoiler-check.mjs plays every game, scrambles every secret and
// checks the view doesn't change by a single letter. Run it after any edit here.
//
// A view: {
//   key    — changes with each round + phase (starts clocks and reveals)
//   round  — "Round 2 of 5" text, turn — whose go it is
//   hold   — ms the phones spend building up a reveal. Until then the TV shows
//            `before` instead of `seats` (scores in storage change the moment a
//            reveal STARTS, so showing them straight away would give it away!)
//   clock  — seconds on this phase's clock (or null)
//   seats  — [{ name, sub, tags, backs, up, out, done }]
//   stage  — { kind, … } what's in the middle (drawn by TvStage.jsx). `full` = hide the seats, it needs the room
//   paused — who paused the game (or null)
//   sfx    — a sound when this phase starts, say — voice clips to play
//   over   — { title, emoji, rows } when the game's finished
// }
import { getGame, kindOf } from '../games/registry'
import { nCards, rankOf, suitOf, VALUES } from '../lib/cards'
import { effectiveTop as shedTop } from '../games/rules/shithead'
import { describeCombo } from '../games/rules/bigTwo'
import { whistTrickWinner } from '../games/rules/knockoutWhist'
import { claimsFor, secs } from '../games/rules/snap'
import { potOf } from '../games/rules/poker'
import { suddenDeath } from '../games/rules/statAttack'
import { getPack, statOf, showValue, unitOf } from '../games/packs'
import { voteSteps, guessSteps, speakerAt } from '../games/rules/imposter'
import { DIAL_CARDS } from '../games/words/dialCards'
import { kindOf as stepKind, doneThisStep, pagesOf, reactCounts, TIMERS as SCRIB_TIMERS } from '../games/rules/scribble'
import { TIMERS as JO_TIMERS, liarsOf, showText } from '../games/rules/joshage'
import { QUESTIONS } from '../games/words/joshageQuestions'
import { questionClips, truthClip } from '../games/rules/joshageVoice'
import { phraseOf, hintFor } from '../games/rules/gobbledygook'
import { deckOf } from '../games/words/noteWords'
import { readerOf } from '../games/rules/dodgyNote'

const card = (c) => ({ id: c.id, label: c.label, red: c.red })
const cards = (list) => (list ?? []).map(card)
const names = (list) => list.join(' & ')
// { name: value } for keys like 'vote:Sam' — and just WHO has one.
const keysOf = (o, prefix) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), v]))
const whoHas = (o, prefix) => Object.keys(keysOf(o, prefix))
const byScore = (scores) => Object.keys(scores ?? {}).sort((a, b) => scores[b] - scores[a])
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export const DRAMA_JO = { pickers: 700, stamp: 2100, lie: 3900, truth: 5200 } // same beats as the phones
export const FLIP_MS = 450

export function publicView(root) {
  if (!root?.gameStarted) return null
  const game = getGame(root.gameMode)
  const order = root.playerOrder ?? []
  const base = { gameId: game.id, name: game.name, emoji: game.emoji, talk: kindOf(game) === 'talk', key: '', round: '', turn: '', hold: 0, clock: null, over: null, paused: root.paused?.by ?? null, seats: order.map((name) => ({ name })), stage: { kind: 'wait' } }
  const view = VIEWS[game.id]?.(root, order)
  return view ? { ...base, ...view } : base
}

// ── 🃏 Card games ───────────────────────────────────────────
const size = (root, p) => (root.hands?.[p] ?? []).length
const cardSeats = (root, order, extra = () => ({})) => order.map((name) => ({ name, sub: nCards(size(root, name)), backs: size(root, name), ...extra(name) }))
// First to empty their hand wins; everyone else is ranked by cards left.
function firstOut(root, order, name, emoji) {
  const winner = order.length > 1 && order.find((p) => size(root, p) === 0)
  if (!winner) return null
  return {
    emoji, title: `${winner} wins ${name}!`,
    rows: [...order].sort((a, b) => size(root, a) - size(root, b)).map((p) => ({ name: p, detail: p === winner ? 'out first!' : `${nCards(size(root, p))} left` })),
  }
}
const drawPile = (root, label = 'Draw pile') => ({ label, back: true, count: (root.deck ?? []).length })
const topOf = (root, n = 1) => cards((root.discardPile ?? []).slice(0, n))

const VIEWS = {
  freeplay: (root, order) => ({
    seats: cardSeats(root, order),
    stage: { kind: 'piles', piles: [drawPile(root), { label: 'Table', cards: topOf(root), count: (root.discardPile ?? []).length }] },
  }),

  gofish(root, order) {
    const books = (p) => root.books?.[p] ?? []
    const total = order.reduce((n, p) => n + books(p).length, 0)
    const rank = [...order].sort((a, b) => books(b).length - books(a).length)
    const best = books(rank[0]).length
    const winners = rank.filter((p) => books(p).length === best)
    return {
      turn: root.currentTurn,
      seats: cardSeats(root, order, (p) => ({ tags: books(p).map((r) => `📚 ${r}s`) })),
      stage: { kind: 'piles', piles: [drawPile(root, 'The pond 🎣')], note: `${total} of 13 books down` },
      over: total >= 13 ? { emoji: '🎣', title: `${names(winners)} win${winners.length > 1 ? '' : 's'} Go Fish!`, rows: rank.map((p) => ({ name: p, detail: plural(books(p).length, 'book') })) } : null,
    }
  },

  crazy8s: (root, order) => ({
    turn: root.currentTurn,
    seats: cardSeats(root, order),
    stage: { kind: 'piles', piles: [drawPile(root), { label: 'Beat this', cards: topOf(root) }], suit: root.declaredSuit || '' },
    over: firstOut(root, order, 'Crazy Eights', '🎵'),
  }),

  blackjack(root, order) {
    const bj = root.blackJack ?? {}
    return {
      turn: root.currentTurn,
      seats: cardSeats(root, order),
      stage: {
        kind: 'piles', piles: [drawPile(root), { label: 'Beat this', cards: topOf(root) }], suit: bj.suit || '',
        note: [bj.pickup > 0 ? `💥 Pick up ${bj.pickup}!` : '', bj.dir === -1 ? '🔄 Going backwards' : ''].filter(Boolean).join(' · '),
      },
      over: firstOut(root, order, 'Black Jack', '🖤'),
    }
  },

  // No "IT'S A MATCH!" here — spotting it is the whole game.
  snap(root, order) {
    const pile = root.discardPile ?? []
    const top = pile[0]?.id
    const match = pile.length > 1 && rankOf(pile[0]) === rankOf(pile[1])
    const claims = match ? claimsFor(root.snap, top, order).map((c) => c.name).sort((a, b) => order.indexOf(a) - order.indexOf(b)) : []
    const inIt = order.filter((p) => size(root, p) > 0)
    const res = root.snap?.result
    return {
      turn: root.currentTurn,
      seats: cardSeats(root, order, (p) => ({ out: size(root, p) === 0 })),
      stage: {
        kind: 'snap', pile: topOf(root, 3), count: pile.length, claims,
        last: res && !claims.length ? { match: res.match, winner: res.winner, count: res.count, times: (res.times ?? []).map((t) => ({ name: t.name, time: secs(t.ms) })) } : null,
      },
      over: order.length > 1 && inIt.length === 1 && pile.length === 0 ? { emoji: '👏', title: `${inIt[0]} wins Snap!`, rows: [] } : null,
    }
  },

  oldmaid(root, order) {
    const left = order.reduce((n, p) => n + size(root, p), 0)
    const loser = left <= 1 ? order.find((p) => size(root, p) === 1) : null
    return {
      turn: root.currentTurn,
      seats: cardSeats(root, order, (p) => (size(root, p) === 0 ? { sub: '✅ safe', out: true } : {})),
      stage: { kind: 'text', emoji: '👵', big: "Who's got the Old Maid?", small: `${left} cards still in play` },
      over: order.length && left <= 1 ? { emoji: '🙅', title: loser ? `${loser} is stuck with the Old Maid!` : 'Game over!', rows: order.map((p) => ({ name: p, detail: p === loser ? '🙀 Old Maid!' : '✅ safe', medal: p === loser ? '👵' : '✅' })) } : null,
    }
  },

  sevens: (root, order) => ({
    turn: root.currentTurn,
    seats: cardSeats(root, order),
    stage: {
      kind: 'tableau',
      rows: ['♠', '♥', '♣', '♦'].map((suit) => ({ suit, cards: cards((root.discardPile ?? []).filter((c) => suitOf(c) === suit).sort((a, b) => VALUES.indexOf(rankOf(a)) - VALUES.indexOf(rankOf(b)))) })),
    },
    over: firstOut(root, order, 'Sevens', '🔢'),
  }),

  knockout(root) {
    const w = root.whist ?? {}
    const { seating = [], alive = [], dogs = [], trick = [], tricksWon = {}, trump = '' } = w
    const leading = !w.trickWinner && trick.length > 1 ? whistTrickWinner(trick, w.leadSuit, trump) : ''
    return {
      key: `${w.round}`, round: `Round ${w.round ?? 1}`,
      turn: w.phase === 'pickTrump' ? w.trumpPicker : w.trickWinner ? '' : root.currentTurn,
      seats: seating.map((name) => ({ name: name, sub: alive.includes(name) ? plural(tricksWon[name] ?? 0, 'trick') : 'knocked out', backs: size(root, name), out: !alive.includes(name), tags: dogs.includes(name) ? ["🐶 dog's life"] : [] })),
      stage: w.phase === 'pickTrump'
        ? { kind: 'text', emoji: '🎩', big: `${w.trumpPicker} is choosing trumps…`, small: w.lastResult }
        : { kind: 'trick', trump, plays: trick.map((t) => ({ ...card(t), who: t.player, win: w.trickWinner === t.player, leading: leading === t.player })) },
      over: w.phase === 'gameOver' ? { emoji: '🎩', title: `${w.champion} wins Knockout Whist!`, rows: [] } : null,
    }
  },

  shithead(root, order) {
    const sh = root.shed ?? {}
    const finished = sh.finished ?? []
    const left = order.filter((p) => !finished.includes(p))
    const pile = root.discardPile ?? [] // top card LAST in this game
    const beat = shedTop(pile)
    const swap = sh.phase === 'swap'
    const over = !swap && order.length > 1 && left.length <= 1
    return {
      turn: swap ? '' : root.currentTurn,
      seats: order.map((p) => ({
        name: p, backs: size(root, p), out: finished.includes(p),
        sub: finished.includes(p) ? `out #${finished.indexOf(p) + 1}` : swap ? (sh[`ready:${p}`] ? '✓ ready' : 'swapping…') : `${size(root, p)} in hand`,
        up: cards(sh[`fu:${p}`]), down: (sh.faceDown?.[p] ?? []).length,
      })),
      stage: swap
        ? { kind: 'text', emoji: '🔀', big: 'Swap your cards, then ready up', small: 'Best ones face up — you play them later' }
        : { kind: 'piles', burn: sh.lastBurn ?? null, piles: [drawPile(root), { label: 'The pile', cards: cards(pile.slice(-1)), count: pile.length }], note: [beat && pile.length && beat.id !== pile[pile.length - 1].id ? `Beat the ${beat.label}` : '', sh.burned ? `🔥 ${sh.burned} burned` : ''].filter(Boolean).join(' · ') },
      over: over ? { emoji: '💩', title: left[0] ? `${left[0]} is the Shithead!` : 'Game over!', rows: [...finished, ...left].map((p, i) => ({ name: p, detail: i < finished.length ? `#${i + 1}` : 'Shithead!', medal: i < finished.length ? undefined : '💩' })) } : null,
    }
  },

  bigtwo(root, order) {
    const b = root.bigTwo ?? {}
    const finished = b.finished ?? []
    const left = order.filter((p) => !finished.includes(p))
    const trick = b.currentTrick ?? []
    return {
      turn: root.currentTurn,
      seats: cardSeats(root, order, (p) => (finished.includes(p) ? { sub: `out #${finished.indexOf(p) + 1}`, out: true } : {})),
      stage: trick.length
        ? { kind: 'combo', cards: cards(trick), who: b.leader, text: b.trickType ? describeCombo(b.trickType, trick) : '' }
        : { kind: 'text', emoji: '2️⃣', big: `${root.currentTurn} leads`, small: b.mustStartWith3D ? 'Must include the 3♦' : 'Anything goes' },
      over: order.length > 1 && left.length <= 1 ? { emoji: '2️⃣', title: `${finished[0]} wins Big Two!`, rows: [...finished, ...left].map((p) => ({ name: p, detail: finished.includes(p) ? `#${finished.indexOf(p) + 1}` : `😖 ${size(root, p)} left` })) } : null,
    }
  },

  // Hole cards only when they're on the table: all-in ("runout") or a showdown.
  poker(root, order) {
    const pk = root.poker ?? {}
    const { inHand = [], folded = [], board = [], busted = [], result } = pk
    const runout = pk.phase === 'runout'
    const live = inHand.filter((p) => !folded.includes(p))
    const shown = (p) => (runout && live.includes(p) ? cards(root.hands?.[p]) : pk.phase === 'handOver' && result?.shown?.[p] ? cards(result.shown[p]) : null)
    const chips = (n) => Number(n ?? 0).toLocaleString('en-GB')
    const champ = order.find((p) => (pk.chips?.[p] ?? 0) > 0)
    return {
      key: `${pk.handNo}`, round: `Hand ${pk.handNo ?? 1} · blinds ${pk.blinds?.small}/${pk.blinds?.big}`,
      turn: pk.phase === 'betting' ? root.currentTurn : '',
      seats: order.map((p) => {
        const out = !inHand.includes(p)
        const bet = pk.bets?.[p] ?? 0
        return {
          name: p, out: out || folded.includes(p), sub: pk.gone?.includes(p) ? '🚪 left' : busted.includes(p) ? '💸 busted' : `💰 ${chips(pk.chips?.[p])}`,
          backs: live.includes(p) && !shown(p) ? 2 : 0, up: shown(p),
          tags: [pk.dealer === p ? 'Ⓓ' : '', folded.includes(p) ? 'folded' : '', live.includes(p) && (pk.chips?.[p] ?? 0) === 0 && pk.phase !== 'handOver' ? '🔥 ALL IN' : '', bet > 0 && pk.phase === 'betting' ? `bet ${chips(bet)}` : '', pk.phase === 'handOver' ? result?.hands?.[p] : ''].filter(Boolean),
        }
      }),
      stage: {
        kind: 'poker', board: cards(board), pot: potOf(pk), handNo: pk.handNo ?? 1,
        holes: runout ? Object.fromEntries(live.map((p) => [p, cards(root.hands?.[p])])) : null,
        winners: pk.phase === 'handOver' ? (result?.winners ?? []).map((w) => ({ name: w.name, amount: chips(w.amount), hand: w.hand ?? '' })) : [],
      },
      over: pk.phase === 'gameOver' ? { emoji: '🤠', title: `${champ} wins all the chips!`, rows: [champ, ...[...busted].reverse()].filter(Boolean).map((p, i) => ({ name: p, detail: i ? 'busted' : `💰 ${chips(pk.chips?.[p])}` })) } : null,
    }
  },

  statattack(root, order) {
    const sa = root.statAttack ?? {}
    const pack = getPack(sa.pack)
    const count = (p) => (sa[`pile:${p}`] ?? []).length
    const res = sa.phase === 'reveal' ? sa.result : null
    const st = res ? statOf(pack, res.stat) : null
    return {
      key: `${sa.round}:${sa.phase}`,
      round: `${pack.emoji} ${suddenDeath(sa) ? 'Sudden death!' : sa.limit === 'all' ? `Round ${sa.round}` : `Round ${sa.round} of ${sa.limit}`}`,
      turn: sa.phase === 'pick' ? sa.chooser : '',
      seats: order.map((name) => ({ name, sub: count(name) ? nCards(count(name)) : 'out', out: !count(name) })),
      stage: res ? {
        kind: 'stat', label: st.label, chooser: res.chooser, low: st.better === 'low',
        rows: res.plays.map((x) => {
          const c = pack.cards[x.card]
          return { who: x.p, name: c.name, pic: c.pic, photo: c.photo ? { file: c.photo.file, credit: [c.photo.author, c.photo.license].filter(Boolean).join(' · ') } : null, value: `${showValue(st, x.value)}`, unit: unitOf(st, x.value), win: res.winner === x.p, tie: res.tied.includes(x.p) }
        }),
        verdict: res.winner ? `🏆 ${res.winner} wins ${nCards(res.plays.length + res.potBefore)}${res.potBefore ? ' (with the middle!)' : ''}` : '🤝 DRAW! The cards go in the middle',
      } : { kind: 'text', emoji: pack.emoji, big: `${sa.chooser} is picking a stat…`, small: (sa.pot ?? []).length ? `🫙 ${nCards(sa.pot.length)} in the middle for the winner` : '' },
      over: sa.phase === 'over' ? { emoji: '⚡', title: `${sa.winner} wins Stat Attack!`, rows: [...order].sort((a, b) => count(b) - count(a)).map((p) => ({ name: p, detail: nCards(count(p)) })) } : null,
    }
  },

  // ── 🗣️ Talking games ──────────────────────────────────────
  imposter(root) {
    const s = root.imposter ?? {}
    const players = s.speakOrder ?? []
    const questions = s.settings?.mode === 'questions'
    const talk = scored(s, players, `${s.roundId}:${s.phase}`, `Round ${s.round} of ${s.settings?.rounds}`, '🕵️', {}, s.phase === 'result' ? s.points : null)
    const cat = questions ? '❓ Secret questions' : `${s.catEmoji ?? ''} ${s.catName ?? ''}`
    const turn = s.turn ?? 0
    const clues = Object.entries(keysOf(s, 'clue:')).sort((a, b) => a[0] - b[0]).map(([, c]) => ({ who: c.who, text: c.text }))
    const voted = whoHas(s, 'vote:')
    if (s.phase === 'reveal') return { ...talk, stage: waiting('🤫', questions ? 'Answer your secret question' : 'Look at your secret card', cat, players, whoHas(s, 'seen:')) }
    if (s.phase === 'clues') return { ...talk, turn: speakerAt(s), stage: { kind: 'clues', cat, speaker: speakerAt(s), clues, lap: Math.floor(turn / players.length) + 1 } }
    if (s.phase === 'vote') {
      return { ...talk, stage: { ...waiting('🗳️', "Who's the Imposter?", questions ? '' : cat, players, voted), question: questions ? s.word : '', clues: questions ? players.map((who) => ({ who, text: s[`ans:${who}`] ?? '—' })) : clues } }
    }
    // The votes have been counted: everyone's phone is playing the same drama.
    if (s.phase === 'guess') {
      const steps = drama(voteSteps(s))
      return { ...talk, hold: steps.at(-1).at, stage: { kind: 'drama', steps, then: { kind: 'grid', title: `🎯 ${s.imposter} was the Imposter!`, sub: 'One guess at the secret word…', words: s.guessOptions ?? [] } } }
    }
    if (s.phase === 'result') {
      const steps = drama(s.caught && !questions ? guessSteps(s) : voteSteps(s))
      return {
        ...talk, hold: steps.at(-1).at + 1200,
        stage: {
          kind: 'drama', steps,
          then: {
            kind: 'facts', title: !s.caught ? '🕵️ The Imposter got away!' : s.guessed ? '🕵️ Caught… but they guessed the word!' : '🎯 Imposter caught!',
            facts: [
              { label: questions ? "Everyone's question" : 'The word was', text: s.word },
              { label: 'The Imposter', text: s.imposter },
              ...(questions ? [{ label: 'Their question', text: s.twin }] : s.settings?.mode === 'undercover' ? [{ label: 'Their word', text: s.twin }] : []),
            ],
            gains: gainsOf(s.points),
          },
        },
      }
    }
    return talk
  },

  dial(root) {
    const s = root.dial ?? {}
    const guessers = (s.order ?? []).filter((p) => p !== s.giver)
    const c = s.card != null ? DIAL_CARDS[s.card] : null
    const face = c ? { left: c.left, right: c.right } : null
    const talk = scored(s, s.order, `${s.roundId}:${s.phase}`, `Round ${s.round} of ${s.total}`, '🎯', {}, s.phase === 'reveal' ? s.points : null)
    if (s.phase === 'clue') return { ...talk, turn: s.giver, stage: { kind: 'dial', title: `🤔 ${s.giver} is thinking of a clue…`, card: face } }
    if (s.phase === 'guess') return { ...talk, stage: { ...waiting('', '', '', guessers, whoHas(s, 'g:')), kind: 'dial', title: s.clue ? `${s.giver}: “${s.clue}”` : `Where does ${s.giver}'s clue go?`, card: face } }
    if (s.phase === 'reveal') {
      return { ...talk, hold: 1900, stage: { kind: 'dial', reveal: true, title: s.clue ? `${s.giver}: “${s.clue}”` : `${s.giver}'s clue`, card: face, target: s.target, needles: Object.entries(keysOf(s, 'g:')).map(([name, value]) => ({ name, value })), gains: gainsOf(s.points) } }
    }
    return talk
  },

  scribble(root) {
    const s = root.scribble ?? {}
    const talk = scored(s, s.order, `${s.roundId}:${s.phase}:${s.step}`, s.total > 1 ? `Round ${s.round} of ${s.total}` : '', '🖍️')
    if (s.phase === 'play') {
      const kind = stepKind(s.step)
      const clock = SCRIB_TIMERS[s.settings?.timer]?.[kind] ?? null
      // Drawings, but never the words they came from. (Half-done ones arrive as live events: lib/liveInk.js)
      if (kind === 'draw') {
        const inks = {}
        for (const e of pagesAt(s, s.step)) inks[e.by] = e.ink
        return { ...talk, clock, stage: { kind: 'drawings', step: `Step ${s.step + 1} of ${s.steps}`, inkKey: `${s.roundId}:${s.step}`, list: s.chain.map((name) => ({ name, done: name in inks, ink: inks[name] ?? '' })) } }
      }
      const [emoji, big] = { write: ['✍️', 'Write something silly'], guess: ['🤔', "What IS that? Write your guess"] }[kind]
      return { ...talk, clock, stage: waiting(emoji, big, `Step ${s.step + 1} of ${s.steps}`, s.chain ?? [], Object.keys(doneThisStep(s))) }
    }
    if (s.phase === 'show') {
      const { book, upto } = s.show
      const pages = pagesOf(s, book).slice(0, upto + 1).filter(Boolean)
      const p = pages.at(-1)
      const say = (x) => (x?.text ? `“${x.text}”` : '😶 (nothing)')
      return {
        ...talk, round: `📖 ${s.chain[book]}'s chain · ${book + 1} of ${s.chain.length}`,
        stage: {
          kind: 'page', page: upto, of: s.steps, by: p?.by ?? '', ink: p && 'ink' in p ? p.ink : null, draw: stepKind(upto) === 'draw', text: say(p),
          verb: p?.skipped ? 'ran out of time ⏰' : { write: 'wrote', draw: 'drew', guess: 'guessed' }[stepKind(upto)],
          before: upto > 0 && stepKind(upto) === 'draw' ? say(pages.at(-2)) : '', reacts: reactCounts(s, book, upto), noise: s[`noise:${book}:${upto}`] ?? 0, mic: !!s.mic,
          started: upto === s.steps - 1 ? say(pages[0]) : '',
        },
      }
    }
    if (s.phase === 'scores') return { ...talk, sfx: 'fanfare', stage: { kind: 'facts', title: '🏆 The scores are in!', facts: [...(s.loudest ? [{ label: '🔊 Loudest laugh of the round', text: `${s.loudest.by} · ${s.loudest.level}/100` }] : []), ...(s.perfect ?? []).map((b) => ({ label: '⭐ Perfect chain', text: s[`e:${b}:0`]?.text ?? '' }))], gains: gainsOf(s.roundPts) } }
    return talk
  },

  joshage(root) {
    const s = root.joshage ?? {}
    const clocks = JO_TIMERS[s.settings?.timer] ?? {}
    const talk = scored(s, s.order, `${s.qid}:${s.phase}`, s.q ? `Question ${s.q} of ${s.total}${s.mult > 1 ? ` · points ×${s.mult}` : ''}` : '', '🤥', {}, s.phase === 'reveal' ? s.gains : null)
    const q = { question: s.item?.text ?? '', topic: s.item?.topic ?? '', final: s.mult === 3 }
    if (s.phase === 'truths') return { ...talk, stage: waiting('🔒', 'Answer truthfully… and secretly', 'Soon everyone will fib about you', s.order, whoHas(s, 't:')) }
    if (s.phase === 'pick') return { ...talk, turn: s.picker, clock: clocks.pick ?? null, stage: { kind: 'grid', title: `🎭 ${s.picker} is picking the topic`, words: (s.choices ?? []).map((i) => QUESTIONS[i].topic) } }
    if (s.phase === 'lie') return { ...talk, clock: clocks.lie ?? null, sfx: 'turn', say: s.settings?.voice === 'on' ? questionClips(s.item, { q: s.q, total: s.total }) : null, stage: { ...waiting('', '', '🤥 Write a fib to fill the blank', liarsOf(s), whoHas(s, 'lie:')), kind: 'question', ...q } }
    if (s.phase === 'vote') return { ...talk, clock: clocks.vote ?? null, stage: { ...waiting('', '', 'Which one is TRUE?', liarsOf(s), whoHas(s, 'pick:')), kind: 'question', ...q, options: (s.opts ?? []).map((o) => ({ id: o.id, text: showText(o.text) })).sort((a, b) => a.text.localeCompare(b.text)).map((o) => o.text) } }
    if (s.phase === 'reveal') {
      const picks = keysOf(s, 'pick:')
      const steps = (s.steps ?? ['t']).map((id) => {
        const o = s.opts.find((x) => x.id === id)
        return { text: showText(o.text), kind: o.kind, by: o.by ?? [], pickers: Object.keys(picks).filter((p) => picks[p] === id) }
      })
      return { ...talk, hold: (steps.length - 1) * DRAMA_JO.lie + DRAMA_JO.truth, stage: { kind: 'josh', ...q, steps, voice: s.settings?.voice === 'on', truthClip: truthClip(s.item), gains: gainsOf(s.gains) } }
    }
    return talk
  },

  gobble(root) {
    const g = root.gobble ?? {}
    const p = phraseOf(g)
    const talk = scored(g, g.order, `${g.n}:${g.phase}`, `Phrase ${g.n} of ${g.total}`, '🤪', { [g.judge]: '⚖️ judge' })
    if (!p || g.phase === 'over') return talk
    const nonsense = p.gob
    if (g.phase === 'play') return { ...talk, clock: g.settings?.timer || null, stage: { kind: 'gobble', text: nonsense, hint: g.hint ? hintFor(p.real) : '', judge: g.judge } }
    return { ...talk, sfx: g.winner ? 'fanfare' : 'sad', stage: { kind: 'gobble', text: nonsense, answer: p.real, winner: g.winner ?? '', pts: g.pts ?? 0 } }
  },

  note(root) {
    const s = root.note ?? {}
    const prompt = deckOf(s.settings?.deck).prompts[s.prompt]
    const talk = scored(s, s.order, `${s.roundId}:${s.phase}`, `Round ${s.round} of ${s.total}`, '✂️')
    const words = (author) => s[`note:${author}`]?.words ?? []
    const seed = (i) => (s.round ?? 0) * 7 + i
    if (s.phase === 'write') return { ...talk, clock: s.settings?.timer || null, stage: waiting('✂️', prompt, 'Build your note!', s.order, whoHas(s, 'note:')) }
    // No names on the notes until the votes are in.
    if (s.phase === 'show') return { ...talk, key: `${talk.key}:${s.upto}`, sfx: 'slam', stage: { kind: 'notes', full: true, prompt, big: true, notes: [{ words: words(s.reel[s.upto]), seed: seed(s.upto) }], sub: `📢 ${readerOf(s)} reads it OUT LOUD · note ${s.upto + 1} of ${s.reel.length}` } }
    if (s.phase === 'vote') return { ...talk, stage: { ...waiting('', '', '🗳️ Vote for the best!', s.order.filter((p) => s.reel.some((a) => a !== p)), whoHas(s, 'vote:')), kind: 'notes', full: true, prompt, notes: s.reel.map((a, i) => ({ words: words(a), seed: seed(i) })) } }
    if (s.phase === 'result') {
      const best = Math.max(0, ...Object.values(s.gains ?? {}))
      return { ...talk, sfx: 'fanfare', stage: { kind: 'notes', prompt, notes: s.reel.map((a, i) => ({ words: words(a), seed: seed(i), by: a, votes: s.gains?.[a] ?? 0, best: best > 0 && s.gains?.[a] === best })).sort((a, b) => b.votes - a.votes) } }
    }
    return talk
  },
}

// The bits every talking game shares: seats with scores, and the final table.
// `points` = this round's points, taken back off for the `before` seats.
function scored(s, order = [], key, round, emoji, tags = {}, points = null) {
  const scores = s.scores ?? {}
  const best = Math.max(0, ...Object.values(scores))
  const top = byScore(scores)
  const seatsWith = (sc) => {
    const lead = Math.max(0, ...Object.values(sc))
    return (order ?? []).map((name) => ({ name, sub: Number(sc[name] ?? 0).toLocaleString('en-GB'), crown: lead > 0 && sc[name] === lead, tags: tags[name] ? [tags[name]] : [] }))
  }
  const winners = top.filter((p) => scores[p] === best)
  return {
    key, round,
    seats: seatsWith(scores),
    before: points ? seatsWith(Object.fromEntries(Object.entries(scores).map(([p, n]) => [p, n - (points[p] ?? 0)]))) : null,
    over: s.phase === 'over' ? { emoji, title: winners.length > 1 ? `${names(winners)} win!` : `${winners[0]} wins!`, rows: top.map((p) => ({ name: p, detail: Number(scores[p]).toLocaleString('en-GB'), medal: scores[p] === best ? '🥇' : undefined })) } : null,
  }
}
// "Everyone's doing something secret": who's done, never what they did.
const waiting = (emoji, big, small, all = [], done = []) => ({ kind: 'wait', emoji, big, small, waiting: all.map((name) => ({ name, done: done.includes(name) })) })
const pagesAt = (s, step) => s.chain.map((_, b) => s[`e:${b}:${step}`]).filter(Boolean)
const gainsOf = (pts) => Object.entries(pts ?? {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n }))
const drama = (steps) => steps.map(({ at, title, sub, who, sound }) => ({ at, title, sub, who, sound }))
