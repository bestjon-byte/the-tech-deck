# How it works

For working on anything shared: multiplayer, chips, effects, the TV. The code's own comments go deeper; this is the map and the reasons.

## Rooms and shared data

A game is a Liveblocks room called `windy-<CODE>`. Two kinds of shared data:

- **Storage** is saved: cards, turns, scores. `src/lib/roomStorage.js` lists all of it. Games with their own state have one object each (`shed`, `poker`, `imposter`…), described at the top of that game's `rules.js`.
- **Presence** disappears with the phone: `{ playerId, phone, bank }`. `playerId` is the player's name. The TV has `{ tv, sound }` and no `playerId`.

The shared parts of storage that most games use:

| Key | What it is |
|---|---|
| `deck`, `discardPile` | Lists of cards `{ id, label, red }`. The pile's top card is at 0, except Sevens and Shithead, which add to the end |
| `hands` | Name → array of cards |
| `playerOrder`, `currentTurn` | The seats, and whose go it is (`''` in talking games and Free Play) |
| `lastAction` | What just happened, and its effect. Only written by `announce()` |
| `gameOptions`, `lastDealCount` | The host's settings, so Play Again can reuse them |
| `bots`, `stakes`, `watch`, `cover`, `paused` | Bots, chips, spectating, away players, pause (below) |

**A player's name is their ID.** Hands, turns and votes are all keyed by it. So two people can't both be Jon: the second is asked for another name (`NameClash.jsx`). A phone that drops out and comes back has the same phone ID (`lib/identity.js`), so it's recognised and gets its cards back.

**Secrets are only hidden on the screen.** Every phone has all of storage. Fine for a family, not for real money.

## Last write wins

If two phones change the same key at nearly the same moment, one change is silently lost, and bad signal makes it likelier. Nearly every nasty bug here has been a version of that:

- *Everyone's cards vanished.* Two phones each set a new room up, and the second one's empty table replaced the first one's cards. Now only the phone that made the room may do it, everybody else joins with `NO_STORAGE`, and Start waits until the server has the room (`engine/roomSaved.js`).
- *The slowest snap won.* There was one `winner` key. Now everyone writes their own `claim:Name` with their reaction time, and one phone compares them.
- *Sorting copied cards.* It saved the whole hand while someone else was taking a card from it. Now sorting never leaves your screen.

So: a key per player for anything people do at once; only the player whose turn it is writes during a turn; and every move re-checks it's still allowed, so late or repeated ones do nothing. Free Play has no turns, so two people really can draw the same card at once: one phone spots it and swaps one of them (`fixTwins`).

## Moves

A move is a plain function in the game's `rules.js`:

```js
export function playCard(storage, { id, cardId }) {
  if (storage.get('currentTurn') !== id) return // always re-check
  …
  announce(storage, `${id} played ${card.label}`, fx)
  advanceTurn(storage, id)
}
```

The screen turns it into something a button can call with `useMove(playCard)`. Bots, `moveFor` and the tests call the same function.

**Moves that happen by themselves** (clearing a trick, dealing the next hand) are done by exactly one phone. `useInCharge(me, preferred, order)` picks it: the preferred player's phone if it's online, otherwise the first online one. It's false while the game's paused or this phone's offline, so a phone waking up with old news can't redo something.

## When a player is stuck, away or out

- **Stuck** (no legal move): `useAutoPass` passes for them after 2.2 seconds, with a countdown everyone sees.
- **Away** on their own go: after 6 seconds everyone gets "Sam's phone is away · Play for Sam". One tap, and one phone makes sensible moves for Sam until Sam's back (`engine/cover.js`, `AwayCover.jsx`, each game's `moveFor`). It asks first, because most of the time Sam's only looking at a text. Stat Attack picks for an away player by itself. In talking games the host's phone gets "Move on without Sam".
- **Out**: they can ask to watch someone's hand live, and that person says yes or no (`engine/spectate.js`, each game's `isOut`). Also for anyone in the room who isn't playing. Bots never need asking.
- **Left** a poker table: folded, and their chips go with them.

A closed app shows as away at once. Sudden loss of signal takes Liveblocks' server 30 seconds or more to notice.

## Bad signal

Moves made offline are kept on the phone and sent when it's back. `ConnectionBanner` says "No signal" straight away, and "Sending…" if a move takes over 1.5 seconds. `useKeepAwake` stops the screen locking, which would drop the connection. The client sends every 16 ms, not Liveblocks' default 100, so it feels instant.

## Host, pause and ending early

- **Host** is storage `host`, the phone ID of whoever made the room, so there's only ever one. If that phone's gone for 5 seconds, anyone can take over.
- **Pause**: anyone can, and anyone can carry on. The board stays mounted underneath, so half-finished drawings and fibs survive. Clocks stop because they all use `lib/gameClock.js`. A reveal that's already playing isn't frozen.
- **End this game** (host: tap Leave, then "Pick another game", or use the pause screen): everyone goes back to the same room, nobody wins and no chips are paid. `HostLeave.jsx` asks because Leave used to look like the only way out.

## Talking games

Played out loud round the table. The phone only keeps the secrets, the votes, the scores and the reveals. They all work the same way:

- One storage object per game, **replaced at the start of every round**, so last round's per-player keys vanish. What lasts the whole game is copied across.
- Every move takes the round it was made for, and does nothing if that's gone.
- `useTalk(me, host)` gives the seats, who's online, and `iRun`: whether this phone does the automatic moves and gets the skip and next buttons.
- **Big reveals only play if you were watching when it happened** (`usePhaseChange`). A phone opened late goes straight to the result.
- Clocks are counted on each phone from when it saw the phase start, so phones don't need to agree the time. At 0 your phone hands in what you've got, and a few seconds later the running phone fills in for anyone missing.

Shared pieces: `engine/talk.js` (rules), `engine/talkBoard.js` (hooks) and `components/TalkBits.jsx` (avatars, waiting list, clock, press-and-hold, winner).

## Chips

Your bank is saved on your **phone**, not under your name (Jon's choice): renaming keeps it, and another phone starts fresh at 1,000. So does going bust.

- **Poker** seats you with your whole bank. Each table has an ID, and your bank moves by what you win or lose *there*, so going back to an old table can't undo chips you won since.
- **Any other card game** can be played for 1, 5, 10 or 25 chips a point (`engine/stakes.js`). Each game's `stakes.js` works out the points, and **they must add up to zero**. One phone saves the result, then every phone moves its own bank, once.
- Nobody loses more than they've got, and the winners share only what was really paid. Bots pay in full.
- Leave before the end and the result never reaches your bank. Rejoin while the winner screen's up to collect it.

## Effects and sound

`announce(storage, message, fx)` shows the message and plays the effect on every phone (`FXLayer.jsx`). `fx` is one of these, or a list:

| `kind` | What it does |
|---|---|
| `slam` | Big title. `title, sub, emoji, tone, cards, confetti, shake, sound`. `who` + `titleMe`/`subMe` give that player their own words. Tones: gold red green blue purple brown fire electric snap rainbow |
| `fly` | Cards fly `from` → `to`: a player's name, or `@pile`, `@deck`, `@pond` (`data-spot`) |
| `bubble` | Speech bubble `at` a seat |
| `ask` | Go Fish's question and answer |

`to: 'Sam'` makes one private. `sound: null` makes it silent (Old Maid's Queen, so nobody hears who's got her). Effects never block taps. In calm mode anything that only moves or flashes is skipped, so an effect has to make sense without it.

`playSfx(name)` makes sounds on the phone itself, except the recorded winner clip and Joshage's voice.

## The TV (`/tv`)

A screen everyone can see. It shows the table, whose go it is, scores and reveals, and **never a secret**.

- `src/tv/publicView.js` is the wall. It copies the public bits out of storage one by one, and `TvApp` and `TvStage` draw only that. Never read a game's storage in those two.
- `tests/rules/tv-spoilers.test.js` plays every game, scrambles every secret, and fails if the TV's view changes by a letter.
- **Scores change the moment a reveal starts**, while the phones are still drumrolling. So those views give `hold` (ms) and the TV shows the old scores until then. Change a reveal's timing on the phones, and change it there too.
- It isn't a player, never writes to storage, and must never use `useInCharge`.
- It does the voice and the big shared sounds when its sound works (browsers need one press first). Phones keep the little personal ones. Otherwise the host's phone does the talking.
- Scribble drawings appear live: phones send new bits of line as events while a TV's there (`lib/liveInk.js`). Lines and the artist's name only, never the words.
- It finds games by itself. A new telly picks its house from the list once, then follows that house's new rooms. "Bring the TV here" on a phone moves it at once.

## Houses and the noticeboard

Two families can play on the same night, so every room belongs to a **house** (`lib/house.js`). Somebody **makes one on purpose** and everyone else picks it off a list (`screens/HousePicker.jsx`), which is what a phone or TV with no house shows first. There's no Create Game without one. (Houses used to make themselves, and one family ended up in several.) You can't make a second house with a name that's already on the list.

Typing in the code of a game somewhere else still works, and moves you to its house. "Change house" on the home screen brings the list back.

Two kinds of small separate room do this (`lib/noticeboard.js`): one per house for its "Newest game" and "Bring the TV here", and one shared front door with the list of houses. They're separate because a Liveblocks room only holds 10 connections. Anyone with the app can see the list of names. A house drops off it after 60 days without a game, and comes back when someone in it makes one.

## Screens and styles

- `src/styles/index.css` lists every stylesheet in order. **The order matters**: when two rules disagree, the later file wins.
- The hand is `position: sticky` at the bottom and `.game-board` uses `overflow: clip`, so the table can't slide under your cards.
- Message slots keep their space, so the table doesn't jump.
- Never put `justify-content: center` on something that scrolls sideways. The left end can't be reached. It's hidden cards once and the Imposter button once. Use `margin: 0 auto` on the inside.
- `small-screens.css` squeezes things for short phones. It may hide decoration, never information.
- The Sort buttons must never wrap, or the hand grows and buries the table.
- Pop-ups inside the top bar have to be portalled to `<body>`, because its blur traps anything fixed.
- All the games are in one download on purpose. Loading each when it's picked would save 54 KB, but a phone left open during an update would then ask for files that no longer exist.

## Limits and keys

- The free Liveblocks plan allows **10 connections a room, TV included**, and **3,000 connected minutes a month** (every phone × every minute), then stops until the 1st. `RoomTrouble.jsx` says so if it happens. Usage: liveblocks.io/dashboard/usage.
- The public key is `PUBLIC_KEY` in `src/liveblocks.config.js`, with the old account's key in a comment under it. The current account is Jon's Google sign-in. Vercel still has an old `VITE_LIVEBLOCKS_PUBLIC_KEY` setting, but nothing reads it.
- `npm run dev` uses the real account's minutes. `npm run test:phones` doesn't.
- `LIVEBLOCKS_SECRET_KEY`, if you have it in `.env.local`, is only for looking at a real room's data when something's gone wrong. It must never be used in the app:

```bash
curl -s -H "Authorization: Bearer $LIVEBLOCKS_SECRET_KEY" "https://api.liveblocks.io/v2/rooms/windy-ABCD/storage?format=json"
```

## If a phone crashes

The crash screen shows what broke, where, and which version, so a screenshot is enough to work from. The last one is also kept on that phone (localStorage `tech-deck-crash`).
