# The Tech Deck

A multiplayer game app for phones: 12 card games and 6 talking games. Everyone's in the same room, each on their own iPhone or iPad, sharing a Liveblocks room. Live at https://the-tech-deck.vercel.app.

Jon maintains it. It began as a project with his son Joshua (11 when it started), and now the whole family plays it on game nights. This file is for you, Claude, to help improve the game when Jon asks.

## Start of a session

1. `git fetch && git status`. Other sessions push to `main`, so be up to date before you change anything. (A whole review was once done on a 5-month-old copy.)
2. Look at `docs/todo.md`. Tick off or delete what you finish, and add new ideas.
3. `npm install`, then `npm run lint && npm test` should be clean before you start.

## Where to look

| Working on | Read |
|---|---|
| Anything multiplayer, chips, the TV, effects | `docs/architecture.md` |
| A particular game | `docs/games/<id>.md` (talking games) or `docs/games/cards.md`, then the top of its `rules.js` |
| A new game | `docs/adding-a-game.md` |

```
src/
  games/registry.js     the list of games, and every field a game can have
  games/<id>/           one game: index.js (name, dealing, settings, how to play),
                        rules.js (setup + moves), Board.jsx (screen), style.css,
                        and maybe bot.js, stakes.js, and its words or cards
  engine/               shared game logic: turns, dealing, who's in charge, bots, chips, pause, host
  components/           shared screen pieces
  screens/              name, home, lobby
  lib/                  small tools with no game in them: cards, sounds, bank, clocks, words
  tv/                   the TV; publicView.js decides what it may show
  styles/               shared styles; index.css lists every stylesheet, in order
tests/rules/            the rules, without a screen
tests/phones/           the real app on several pretend phones
```

## Rules that matter

Each of these is here because breaking it broke a real game.

1. **Liveblocks is last-write-wins, per key.** Two phones changing one key at the same moment means one change vanishes. If everyone can act at once, give each player a key (`vote:Sam`), never a shared list.
2. **Only the phone that made the room sets it up** (`newRoomStorage`). Anyone else doing it wipes the table.
3. **Every move checks it's still allowed** (whose turn, which round, which phase) inside `rules.js`. Double taps and two phones doing the same thing must be harmless.
4. **Things that happen by themselves are done by one phone**: `useInCharge`. Never all of them, never one fixed phone.
5. **Never save a hand from a phone that isn't changing it.** Sorting is only on the screen.
6. **Never count `useOthers()` yourself.** The TV is in there, and a reconnecting phone can be in twice. Use `useOnline` / `namesOf` (`engine/players.js`).
7. **Never use `Date.now()` for a countdown.** Use `lib/gameClock.js`, which stops when the game's paused.
8. **Rules go in `rules.js` as plain functions** `move(storage, …)`, and the screen calls them with `useMove`. That's what makes them testable.
9. **The TV only gets what `publicView.js` copies out**, and only what every player can already see on their own phone.
10. **People sit together.** Never show someone's secret on another player's phone. Secrets are press-and-hold.
11. **The Innuendo deck's golden rule:** every word and prompt must be 100% innocent on its own, with nothing about kids or school. It's a family app.
12. **Our own names, words and look.** Several games are in a well-known genre. Never copy a commercial game's name, cards or questions.
13. The Liveblocks **secret** key never goes in the app. Only the public key does.

Cards have an `id`; use it as the React key, never the label (some games use two packs). Liveblocks v3 `LiveObject` has no `toObject()`: use `.keys()`, `.get()` and `.toJSON()`.

## House style

- Plain JavaScript, no TypeScript. Short comments that say **why**, in plain English, like the rest of the code.
- Reuse before you write: `engine/`, `components/GameTable.jsx` (card games), `components/TalkBits.jsx` and `engine/talkBoard.js` (talking games), `lib/cards.js`, `lib/text.js`.
- Words on screen are British, friendly and short.
- It has to work on a 320px-wide phone and an iPhone SE's height, with calm mode on (no animation), and with bad signal.
- Fixing a bug? Write the test that fails first. Multiplayer bugs go in `tests/phones/bugs.test.js`.

## Testing

- `npm test`: about 5 seconds. Deals and plays every game with random moves, checks no card or chip is lost, and checks the TV gives nothing away. Run it all the time.
- `npm run test:phones`: about a minute. Runs against Liveblocks' own local server, so it never touches a real room. Needs `bun`. Run it before anything ships. If a new game or setting isn't covered, add it.
  - `SHOTS=/some/folder npm run test:phones` saves a picture of every game on every phone. Look at them after changing a screen.
  - `APP=/path/to/old/checkout` runs the same tests on another copy, to prove a new test fails on the old code.
- Neither can check real iPhones, real sound, or whether a game's any fun. Say what you couldn't check.

## Shipping

Work on a branch. When it's finished and there's no open question that changes what gets built, **put it on `main` without waiting to be asked** (`main` is the live site, and testing with four people is far easier there):

1. `git fetch`, merge `origin/main`, then lint, both sets of tests, and build.
2. Fast-forward `main` and push. Vercel takes about 30 seconds.
3. Check the live site has the new short hash: fetch the page, find `assets/index-*.js`, and look for the hash in it.
4. **Finish by telling Jon the build reference**, e.g. `v54598c5`. It's at the bottom of the home screen, so he can check every phone is on it. Phones need the app swiped away and reopened.

If there is a question like that, push only the branch and ask. Cloud sessions may be stopped from pushing to `main` until Jon approves it.

Update the docs in the same piece of work. This file is loaded every session, so keep it about this long; details go in `docs/`.
