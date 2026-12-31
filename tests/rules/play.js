// ── Playing whole games with random moves ───────────────────
//
// deal(game, players) sets one up; play(game, st, players, see) plays it to the end
// through the same rules the phones use, calling see(st) after every move. Used by
// games.test.js (does it finish, are all the cards still there?) and
// tv-spoilers.test.js (does the TV give anything away?). New game? Add it here.
import { GAMES, optionsFor } from '../../src/games/registry'
import { newRoomStorage } from '../../src/lib/roomStorage'
import { LiveObject, plain } from '../../src/liveblocks.config'
import { rankOf, suitOf, SUITS } from '../../src/lib/cards'
import * as freeplay from '../../src/games/freeplay/rules'
import * as gofish from '../../src/games/gofish/rules'
import * as crazy8s from '../../src/games/crazy8s/rules'
import * as blackjack from '../../src/games/blackjack/rules'
import { chooseBlackJackMove } from '../../src/games/blackjack/bot'
import * as snap from '../../src/games/snap/rules'
import * as oldmaid from '../../src/games/oldmaid/rules'
import * as sevens from '../../src/games/sevens/rules'
import * as knockout from '../../src/games/knockout/rules'
import * as shithead from '../../src/games/shithead/rules'
import * as bigtwo from '../../src/games/bigtwo/rules'
import * as poker from '../../src/games/poker/rules'
import * as statattack from '../../src/games/statattack/rules'
import { getPack } from '../../src/games/statattack/packs'
import * as imposter from '../../src/games/imposter/rules'
import * as dial from '../../src/games/dial/rules'
import * as scribble from '../../src/games/scribble/rules'
import * as joshage from '../../src/games/joshage/rules'
import * as gobble from '../../src/games/gobble/rules'
import * as note from '../../src/games/note/rules'

export { GAMES, plain }
export const NAMES = ['Joshua', 'Jon', 'Sam', 'Grandma', 'Kate', 'Ben', 'Mo', 'Zoe']
export const rnd = (n) => Math.floor(Math.random() * n)
export const pick = (a) => a[rnd(a.length)]
export const chance = (p) => Math.random() < p

// A room with this game just dealt. `picked` = settings; anything left out is random.
export function deal(game, players, picked = {}) {
  const st = new LiveObject(newRoomStorage())
  const random = Object.fromEntries((game.options ?? []).map((o) => [o.id, pick(o.choices).value]))
  st.set('gameMode', game.id)
  game.setup({
    storage: st, playerIds: players, banks: {}, host: players[0],
    count: game.deal.perPlayer ? game.deal.perPlayer(players.length) : 7,
    options: game.options ? optionsFor(game, { ...random, ...picked }) : undefined,
  })
  st.set('gameStarted', true)
  return st
}

export const handOf = (st, p) => st.get('hands').get(p) ?? []
const turnOf = (st) => st.get('currentTurn')
const state = (st, key) => plain(st.get(key))

export function play(game, st, players, see = () => {}) {
  see(st)
  PLAY[game.id](st, players, () => see(st))
}

// Take turns until somebody's won, or it's clearly never going to end.
function turns(st, over, go, seen, limit = 5000) {
  for (let i = 0; i < limit && !over(); i++) { go(turnOf(st)); seen() }
}
const someoneOut = (st, P) => () => P.some((p) => handOf(st, p).length === 0)

const PLAY = {
  freeplay(st, P, seen) {
    for (let i = 0; i < 60; i++) {
      const p = pick(P), hand = handOf(st, p), x = rnd(10)
      if (x < 4) freeplay.drawCard(st, p)
      else if (x < 8 && hand.length) freeplay.playCard(st, p, pick(hand).id)
      else if (x < 9) freeplay.undoPlay(st, p)
      else freeplay.shuffleDiscardIntoDeck(st)
      seen()
    }
  },
  gofish(st, P, seen) {
    turns(st, () => P.reduce((n, p) => n + (st.get('books').get(p) ?? []).length, 0) >= 13, (p) => {
      const hand = handOf(st, p)
      if (!hand.length) gofish.emptyHandMove(st, p)
      else gofish.askForRank(st, { askerId: p, targetId: pick(P.filter((x) => x !== p)), rank: rankOf(pick(hand)) })
    }, seen)
  },
  crazy8s(st, P, seen) {
    turns(st, someoneOut(st, P), (p) => {
      const ok = handOf(st, p).filter((c) => crazy8s.isPlayable(c, st.get('discardPile').get(0), st.get('declaredSuit')))
      if (ok.length) crazy8s.playCard(st, { id: p, cardId: pick(ok).id, chosenSuit: pick(SUITS) })
      else crazy8s.autoDraw(st, p)
    }, seen)
  },
  blackjack(st, P, seen) {
    turns(st, someoneOut(st, P), (p) => {
      const move = chooseBlackJackMove({ hand: handOf(st, p), table: blackjack.readTable(st), level: pick(['easy', 'medium', 'hard']), players: P.length })
      if (move) blackjack.doPlay(st, { id: p, cardIds: move.cards.map((c) => c.id), suit: move.suit })
      else blackjack.doTake(st, p)
    }, seen)
  },
  snap(st, P, seen) {
    const pile = st.get('discardPile')
    const over = () => pile.length === 0 && P.filter((p) => handOf(st, p).length).length === 1
    turns(st, over, (p) => {
      if (pile.length > 1 && rankOf(pile.get(0)) === rankOf(pile.get(1))) {
        const match = pile.get(0).id
        for (const q of P) if (chance(0.8) || q === P[0]) { snap.claimSnap(st, q, match, 200 + rnd(900)); seen() }
        snap.awardPile(st, match)
      } else {
        if (chance(0.02)) snap.wrongSnap(st, pick(P))
        snap.flipCard(st, p)
      }
    }, seen, 60000)
  },
  oldmaid(st, P, seen) {
    turns(st, () => P.reduce((n, p) => n + handOf(st, p).length, 0) <= 1, (p) => {
      const from = oldmaid.nextHolder(P, p, state(st, 'hands'))
      oldmaid.takeCard(st, { fromId: from, toId: p, index: rnd(handOf(st, from).length) })
    }, seen)
  },
  sevens(st, P, seen) {
    turns(st, someoneOut(st, P), (p) => {
      const ok = handOf(st, p).filter((c) => sevens.canPlay(c, sevens.suitRanges(sevens.readTable(st))))
      if (ok.length) sevens.playCard(st, { id: p, cardId: pick(ok).id })
      else sevens.pass(st, p)
    }, seen)
  },
  knockout(st, P, seen) {
    const w = () => state(st, 'whist')
    turns(st, () => w().phase === 'gameOver', (p) => {
      const now = w()
      if (now.phase === 'pickTrump') return knockout.pickTrump(st, { id: now.trumpPicker, suit: pick(SUITS) })
      if (now.trickWinner) return knockout.resolveTrick(st, knockout.trickId(now))
      if (now.dogs.includes(p) && chance(0.4)) knockout.holdCard(st, { id: p })
      const hand = handOf(st, p)
      const ok = hand.filter((c) => knockout.legalWhistPlay(c, hand, now.leadSuit))
      if (ok.length) knockout.playCard(st, { id: p, cardId: pick(ok).id })
    }, seen)
  },
  shithead(st, P, seen) {
    const s = () => state(st, 'shed')
    for (const p of P) { shithead.swap(st, { id: p, handId: handOf(st, p)[0].id, fuId: s()[`fu:${p}`][0].id }); shithead.setReady(st, { id: p }); seen() }
    shithead.startPlay(st)
    seen()
    turns(st, () => s().finished.length >= P.length - 1, (p) => {
      const now = s(), hand = handOf(st, p), up = now[`fu:${p}`]
      const layer = shithead.layerOf(hand, up)
      if (layer === 'faceDown') return shithead.play(st, { id: p, source: layer, keys: [rnd(now.faceDown[p].length)] })
      const top = shithead.effectiveTop(shithead.readPile(st))
      const ok = (layer === 'hand' ? hand : up).filter((c) => shithead.canPlay(c, top))
      if (!ok.length) return shithead.autoPickUp(st, p)
      // Lowest first (magic cards last), like a person would, or the game goes on for ever.
      // But not every time: two robots who never vary can go round in circles.
      const c = chance(0.15) ? pick(ok) : ok.sort((a, b) => cost(a) - cost(b))[0]
      shithead.play(st, { id: p, source: layer, keys: ok.filter((x) => rankOf(x) === rankOf(c)).map((x) => x.id) })
    }, seen)
  },
  bigtwo(st, P, seen) {
    const s = () => state(st, 'bigTwo')
    turns(st, () => s().finished.length >= P.length - 1, (p) => {
      const plays = bigtwo.legalPlays(handOf(st, p), s().trickType, s().mustStartWith3D)
      if (!plays.length) return bigtwo.autoPass(st, p)
      if (s().trickType && chance(0.2)) return bigtwo.doPass(st, { id: p })
      bigtwo.doPlay(st, { id: p, cardIds: pick(plays).map((c) => c.id ?? c) })
    }, seen)
  },
  poker(st, P, seen) {
    turns(st, () => state(st, 'poker').phase === 'gameOver', (p) => {
      const pk = state(st, 'poker')
      if (pk.phase === 'handOver') return poker.nextHand(st, pk.handNo)
      if (pk.phase === 'runout') return poker.runoutStep(st, pk.handNo, pk.board.length)
      const o = poker.optionsFor(pk, p), x = Math.random()
      if (x < 0.12 && o.toCall > 0) return poker.doAction(st, { id: p, kind: 'fold' })
      if (x < 0.3) return poker.doAction(st, { id: p, kind: 'raise', amount: x < 0.2 ? o.maxTo : o.minTo })
      poker.doAction(st, { id: p, kind: o.toCall > 0 ? 'call' : 'check' })
    }, seen)
  },
  statattack(st, P, seen) {
    const s = () => state(st, 'statAttack')
    turns(st, () => s().phase === 'over', () => {
      statattack.pickStat(st, s().chooser, pick(getPack(s().pack).stats).id, s().round)
      seen()
      statattack.finishRound(st, s().round)
    }, seen, 20000)
  },
  imposter(st, P, seen) {
    const s = () => state(st, 'imposter')
    while (s().phase !== 'over') {
      const r = s().round
      for (const p of P) { imposter.giveAnswer(st, p, `answer ${rnd(99)}`, r); imposter.markSeen(st, p, r); seen() }
      imposter.startClues(st, r)
      while (s().phase === 'clues') { seen(); imposter.finishClue(st, r, s().turn, `clue${rnd(99)}`) }
      for (const p of P) { imposter.castVote(st, p, pick(P.filter((x) => x !== p)), r); seen() }
      imposter.countVotes(st, r)
      seen()
      if (s().phase === 'guess') { imposter.makeGuess(st, s().imposter, pick(s().guessOptions), r); seen() }
      imposter.nextRound(st, r)
      seen()
    }
  },
  dial(st, P, seen) {
    const s = () => state(st, 'dial')
    while (s().phase !== 'over') {
      const { round, giver, choices } = s()
      dial.pickCard(st, giver, choices[0], round); seen()
      dial.giveClue(st, giver, 'a cup of tea', round); seen()
      for (const p of P) { dial.lockGuess(st, p, rnd(101), round); seen() }
      dial.reveal(st, round); seen()
      dial.nextRound(st, round); seen()
    }
  },
  scribble(st, P, seen) {
    const s = () => state(st, 'scribble')
    while (s().phase !== 'over') {
      const r = s().round
      while (s().phase === 'play') {
        const { step } = s()
        for (const p of P) {
          const page = step % 2 ? `${rnd(9)},1,${Array.from({ length: 40 }, () => rnd(300))}` : `a ${pick(['cat', 'bus', 'vicar'])} on a bike`
          if (chance(0.95)) scribble.submitPage(st, p, page, r, step)
          seen()
        }
        if (step === s().step) scribble.fillMissing(st, r, step)
        seen()
      }
      while (s().phase === 'show') {
        const { book, upto } = s().show
        for (const p of P) if (chance(0.7)) { scribble.setMic(st, p, r, true); scribble.setNoise(st, p, r, book, upto, rnd(101)) }
        for (const p of P) scribble.reactPage(st, p, r, book, upto, pick(scribble.REACTIONS).id)
        seen()
        scribble.showNext(st, r, book, upto); seen()
      }
      scribble.nextRound(st, r); seen()
    }
  },
  joshage(st, P, seen) {
    const s = () => state(st, 'joshage')
    if (s().phase === 'truths') {
      for (const p of P) { joshage.submitTruths(st, p, s()[`pr:${p}`].map(() => `truth ${rnd(999)}`)); seen() }
      joshage.startQuestions(st); seen()
    }
    while (s().phase !== 'over') {
      const { q } = s()
      if (s().phase === 'pick') { joshage.pickTopic(st, s().picker, s().choices[0], q); seen() }
      for (const p of joshage.liarsOf(s())) { joshage.submitLie(st, p, `my fib ${rnd(999)}`, q); seen() }
      joshage.startVote(st, q); seen()
      for (const p of joshage.votersOf(s())) {
        joshage.castPick(st, p, pick(s().opts).id, q)
        joshage.toggleLike(st, p, pick(s().opts).id, q)
        seen()
      }
      joshage.reveal(st, q); seen()
      joshage.nextQuestion(st, q); seen()
    }
  },
  gobble(st, P, seen) {
    const s = () => state(st, 'gobble')
    while (s().phase !== 'over') {
      const { n, judge } = s()
      if (chance(0.5)) gobble.giveHint(st, judge, n)
      seen()
      gobble.award(st, judge, pick([null, ...P.filter((p) => p !== judge)]), n); seen()
      gobble.changeWinner(st, judge, pick([null, ...P.filter((p) => p !== judge)]), n); seen()
      gobble.nextPhrase(st, n); seen()
    }
  },
  note(st, P, seen) {
    const s = () => state(st, 'note')
    while (s().phase !== 'over') {
      const r = s().round
      for (const p of P) if (chance(0.9)) { note.submitNote(st, p, Array.from({ length: 4 + rnd(9) }, () => rnd(note.TRAY)), r); seen() }
      note.startShow(st, r); seen()
      while (s().phase === 'show') { note.showNext(st, r, s().upto); seen() }
      for (const p of P) { note.castVote(st, p, pick(s().reel.filter((a) => a !== p)) ?? '', r); seen() }
      note.countVotes(st, r); seen()
      note.nextRound(st, r); seen()
    }
  },
}
const cost = (c) => (['2', '3', '10'].includes(rankOf(c)) ? 20 : shithead.shedVal(c))
export { rankOf, suitOf }
