import { tallyStake } from '../../engine/stakes'
import { nCards, rankOf } from '../../lib/cards'
import { LiveObject } from '../../liveblocks.config'
import { dealAll } from '../../engine/table'
import { beginTurns, advanceTurnWhile, readPlayerOrder } from '../../engine/turns'
import { clearAnnouncements, announce } from '../../engine/announce'

// How long after the first SNAP everyone else still has to get theirs in.
// The drumroll plays for this long, then the fastest reaction wins.
export const SNAP_WINDOW_MS = 2000

// Set up Snap: deal the whole deck out as face-down stacks and start turns.
//
// Storage `snap` holds:
//   claim:Name → { match, ms }  — Name hit SNAP on the match whose top card is
//                                 `match`, `ms` after it appeared on THEIR phone
//   result     → { match, winner, count, times: [{ name, ms }] } — the last
//                                 snap decided, so every phone shows the reveal
// Everyone writes only their own claim key, so two snaps at once can never
// wipe each other out (one shared "winner" key did — last write won, which
// meant the SLOWEST snap to reach the server took the pile).
export function setupSnap({ storage, playerIds }) {
  dealAll(storage, playerIds)
  beginTurns(storage, playerIds)
  storage.set('snap', new LiveObject({}))
  clearAnnouncements(storage)
}

// Everyone who snapped on one match, fastest first (a dead heat goes to
// whoever's earlier in the play order). `snap` is a plain object.
export function claimsFor(snap, match, order = []) {
  if (match == null) return []
  const seat = (name) => { const i = order.indexOf(name); return i < 0 ? order.length : i }
  return Object.entries(snap ?? {})
    .filter(([key, claim]) => key.startsWith('claim:') && claim?.match === match)
    .map(([key, claim]) => ({ name: key.slice('claim:'.length), ms: claim.ms }))
    .sort((a, b) => a.ms - b.ms || seat(a.name) - seat(b.name))
}

// 0.312s
export const secs = (ms) => `${(ms / 1000).toFixed(3)}s`

// The whole middle pile goes under this player's cards.
function takePile(storage, id) {
  const centreList = storage.get('discardPile')
  const hands = storage.get('hands')
  const pile = []
  while (centreList.length > 0) { pile.push(centreList.get(0)); centreList.delete(0) }
  hands.set(id, [...(hands.get(id) ?? []), ...pile])
  return pile
}

// Whoever's turn it is has no cards left? On to the next player who has.
function skipEmpty(storage) {
  const hands = storage.get('hands'), now = storage.get('currentTurn')
  const out = (p) => (hands.get(p) ?? []).length === 0
  if (out(now)) advanceTurnWhile(storage, now, out)
}

export function flipCard(storage, id) {
  const centreList = storage.get('discardPile')
  const top = centreList.length > 0 ? centreList.get(0) : null
  if (top && claimsFor(storage.get('snap').toJSON(), top.id).length > 0) return // a snap is being decided
  if (storage.get('currentTurn') !== id) return
  const handsObj = storage.get('hands')
  const myStack = handsObj.get(id) ?? []
  if (myStack.length === 0) return
  const card = myStack[0]
  handsObj.set(id, myStack.slice(1))
  centreList.insert(card, 0)

  // Nobody has a card left to flip and there's nothing to snap? Then the game
  // would be stuck forever — so whoever flipped the last card survived to the
  // end and keeps the whole pile (which makes them the winner).
  const everyoneOut = readPlayerOrder(storage).every((pid) => (handsObj.get(pid) ?? []).length === 0)
  const isMatch = centreList.length >= 2 && rankOf(centreList.get(0)) === rankOf(centreList.get(1))
  if (everyoneOut && !isMatch) {
    takePile(storage, id)
    announce(storage, `${id} flipped the last card with no snap — and keeps the pile! 🏆`)
    return
  }

  // Move to the next player who still has cards.
  advanceTurnWhile(storage, id, (pid) => (handsObj.get(pid) ?? []).length === 0)
}

// Pressing SNAP puts your name in for this match, with your reaction time.
// Each player has their own key, so snaps landing together can't clobber
// each other — the decision is made later from everyone's times.
export function claimSnap(storage, id, match, ms) {
  const centreList = storage.get('discardPile')
  if (centreList.length < 2 || centreList.get(0).id !== match) return // that match is gone
  if (rankOf(centreList.get(0)) !== rankOf(centreList.get(1))) return // not a match
  const snapObj = storage.get('snap')
  if (snapObj.get(`claim:${id}`)?.match === match) return // already in
  snapObj.set(`claim:${id}`, { match, ms })
}

// Smacking SNAP when the top two cards DON'T match is a mis-snap: the culprit
// loses up to 5 cards to the bottom of the middle pile (back into play for
// everyone else to win). This is what stops people just mashing the button.
export function wrongSnap(storage, id) {
  const centreList = storage.get('discardPile')
  // Re-check it genuinely isn't a snap, so we never punish a true (if slow) call.
  if (centreList.length >= 2 && rankOf(centreList.get(0)) === rankOf(centreList.get(1))) return
  const handsObj = storage.get('hands')
  const myStack = handsObj.get(id) ?? []
  if (myStack.length === 0) return // nothing to lose
  const n = Math.min(5, myStack.length)
  const penalty = myStack.slice(0, n)
  handsObj.set(id, myStack.slice(n))
  penalty.forEach((card) => centreList.push(card)) // push = onto the bottom of the pile
  tallyStake(storage, `miss:${id}`) // 💰 each mis-snap costs a point when playing for chips
  // That was their last card, and it's their turn? It moves on, or nobody could ever
  // flip again. (Nobody has any? Then they keep the pile, like flipping the last card.)
  if (readPlayerOrder(storage).every((p) => (handsObj.get(p) ?? []).length === 0)) takePile(storage, id)
  else skipEmpty(storage)
  announce(storage, `❌ ${id} mis-snapped — lost ${n} card${n === 1 ? '' : 's'}!`, [
    {
      kind: 'slam', tone: 'red', emoji: '❌', title: 'MIS-SNAP!', burst: false, shake: true, sound: 'buzz',
      who: id, sub: `${id} loses ${n} card${n === 1 ? '' : 's'}`, subMe: `Oops! You lose ${n} card${n === 1 ? '' : 's'}`,
    },
    { kind: 'fly', from: id, to: '@pile', count: n },
  ])
}

// When the drumroll's over, the fastest reaction gets the pile. Re-checks the
// match is still on top, so it can never be handed out twice.
export function awardPile(storage, match) {
  const centreList = storage.get('discardPile')
  if (centreList.length < 2 || centreList.get(0).id !== match) return // already decided
  const snapObj = storage.get('snap')
  const times = claimsFor(snapObj.toJSON(), match, readPlayerOrder(storage))
  if (times.length === 0) return
  const winner = times[0].name
  const won = takePile(storage, winner)

  snapObj.set('result', { match, winner, count: won.length, times })
  for (const key of [...snapObj.keys()]) if (key.startsWith('claim:')) snapObj.delete(key)
  announce(storage, `SNAP! ${winner} grabbed ${nCards(won.length)} in ${secs(times[0].ms)} 👏`)

  skipEmpty(storage)
}

// 📵 A go for somebody whose phone has gone: just the flip. Nobody snaps for them!
export const moveFor = flipCard
