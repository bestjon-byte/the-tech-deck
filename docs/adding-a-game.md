# Adding a game

A game is a folder in `src/games/`, a line in the registry, and its tests. The lobby, the how-to-play pop-up, Play Again, pausing, chips and spectating all work from that.

Good ones to copy: **Sevens** (the simplest card game) and **Dial It In** (the simplest talking game).

## 1. Rules: `src/games/<id>/rules.js`

A setup function, then the moves. All plain functions of `storage`.

```js
export function setupMyGame({ storage, playerIds, count, options, host }) {
  dealToPlayers(storage, playerIds, count) // or dealAll: the whole pack
  beginTurns(storage, playerIds)
  clearAnnouncements(storage)
}

export function playCard(storage, { id, cardId }) {
  if (storage.get('currentTurn') !== id) return // re-check everything: this may arrive late or twice
  …
  announce(storage, `${id} played ${card.label}`)
  advanceTurn(storage, id)
}
```

Needs its own state? Add an empty `LiveObject` for it in `src/lib/roomStorage.js`, and `storage.set('mygame', new LiveObject({…}))` in setup. Write what's in it at the top of the file.

A talking game uses `startTalking`, `zeroScores` and friends from `engine/talk.js`, replaces its whole object every round, and passes the round to every move. See "Talking games" in [architecture.md](architecture.md).

## 2. Screen: `src/games/<id>/Board.jsx`

It gets one prop, `playerName`.

- **Card game:** wrap it in `<GameTable>` (top bar, turn banner, messages). Inside: `Opponent` for each of `useTurns(me).otherPlayers`, your table, then `<Hand>`. Return `<Dealing />` until the cards arrive, and `<WinnerScreen>` at the end.
- **Talking game:** start from `useTalk(me, state?.host)`, with `TalkLoading`, `WaitingFor`, `Clock`, `HoldToPeek` and `TalkWinner` from `TalkBits.jsx`.
- Call moves with `useMove(rules.playCard)`.
- If someone can have no legal move, add `useAutoPass` and `<AutoPassNotice>`.
- Its own styles go in `style.css`, added to `src/styles/index.css` with the other games.

## 3. Say what it is: `src/games/<id>/index.js`

```js
export default {
  id: 'mygame', name: 'My Game', emoji: '🎲', Board,
  deal: { pickable: false, perPlayer: (n) => (n > 4 ? 5 : 7) },
  setup: setupMyGame,
  moveFor,
  rules: { objective: '…', howTo: ['…', '…'], win: '…' },
}
```

Then add it to `GAMES` in `src/games/registry.js`. Every field it can have is listed at the top of that file.

## 4. The extras

| For | Add |
|---|---|
| Somebody's phone going (any game with turns) | `moveFor(storage, name)`: one sensible, legal go |
| Playing for chips | `stakes.js` with `summary` and `settle(root)`. Points must add up to zero |
| Spectating, if players drop out | `isOut(root, name)` |
| Computer players | `bots: { max: 4 }`, a `bot.js` with `botMove(storage, name, level)`, and `useBotTurn` in the board |
| Settings in the lobby | `options` |

## 5. The TV

Add it to `VIEWS` in `src/tv/publicView.js`: only what everybody can already see on their own phone. If it has a build-up before a reveal, give `hold` so the scores wait.

## 6. Tests

1. `tests/rules/play.js`: add it to `PLAY`, playing with random moves. That gets you "does it finish", "are all the cards still there" and "do the chips add up".
2. `tests/rules/tv-spoilers.test.js`: add its secrets to `SECRETS`.
3. `tests/rules/cards.test.js` or `talk.test.js`: the rules people will argue about.
4. `tests/phones/games.test.js`: add its name to a shelf, so it's opened on real screens.

Forget the first two and the tests fail with its name.

## 7. Write it down

House rules, and **why**, in `docs/games/`. Add it to the list in `readme.md`. Then play it with people: nearly every talking game changed after its first go at the table.
