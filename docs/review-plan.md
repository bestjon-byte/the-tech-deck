# The Tech Deck: review and tidy-up plan

30 December 2026, reviewed at commit `78f76a2`. Kept as a record of what was found and why things changed.

## What happened

Jon approved it, and phases 1 to 4 were done overnight, plus away players from phase 5. **What's left is in [todo.md](todo.md).** The rest of this page is the plan as it was approved.

What was decided or changed along the way:

- **Same names:** the second person picks another name. A phone that reconnects is recognised.
- **No preview links.** Testing with four people is far easier on the live site, so finished work goes to `main` after the tests pass.
- **`CLAUDE.md`** is for Claude helping Jon, and nothing else. It was called `claude.md`, which Claude only finds by itself on a Mac: cloud sessions never loaded it.
- **Games still load in one go** (phase 3, step 7). Loading them one by one saved only 54 KB, and a phone left open during an update would have asked for files that no longer existed. Only the TV is separate.
- **Joshua's original guide** is `how-it-started.md`. `instruction.md` was an empty file, so it's gone.

Bugs the plan didn't know about, found by the new tests and fixed:

- On a slow connection, a TV or second phone opening a new room could drop the host's choice of game.
- Snap froze if you mis-snapped your last cards away on your own turn.
- An orange "Sending…" strip covered the turn banner for a second after every single move.
- The TV never showed who was playing Free Play.

## The verdict

The app is in better shape than you feared. The shared parts (`src/engine`, `src/lib`, the game registry, the TV spoiler wall) are good and worth keeping. There is very little dead code.

What has gone wrong:

1. **Nobody has been testing it.** There isn't a single automated test. The family has been the test suite, and it has missed some real howlers.
2. **Each new game was copied from the last one.** The same helpers now exist three to six times, and eight card games keep their rules inside the screen code, where they can't be tested.
3. **The docs are a mess.** `claude.md` is 8,200 words of diary, rules and reference, loaded into every session. The readme is still the original "learn vibe coding" tutorial. `instruction.md` is an empty file.

Fix the bugs first, then add tests, then refactor. Refactoring 18 multiplayer games with no tests would be bloody stupid.

## How I checked

- Read all the app code in `src/`. I skimmed rather than proofread the word lists, card packs and stylesheet.
- Ran lint and build (both clean) and the TV spoiler check (passes: 720 games, 57,336 moments).
- Ran the real app with three pretend phones and a TV against Liveblocks' own local test server. No live rooms were touched.
- 17 of the 18 games opened on all three phones with no crash and no sideways scrolling. Imposter wasn't opened, because of bug 2 below.
- **Not checked:** real iPhones, real sound or microphone, full games played through in the browser, or why the app sometimes "crashes and kicks everyone out".

## Bugs

### Reproduced

| # | Bug | What I saw | Fix |
|---|---|---|---|
| 1 | **Cards vanish and the turn sticks** (the mystery in your todo list) | If the host's signal drops just as the room opens and they press Start, the hands or turn order can get wiped: 5 bad starts in 15. With a second phone or TV opening the room at the same moment, 29 in 30 went wrong. The end result matches the note in your todo list exactly. The TV now jumps into new rooms by itself, so it's more likely than it was. | Only the room's creator sets it up, and Start waits until the room has saved. I tried this: 45 good starts out of 45. (These were worst-case timings in a test script. A dropout a third of a second after opening did no harm in 10 tries.) |
| 2 | **Imposter's tile can't be reached on a phone** | It sits off the left edge of the Talking games list and won't scroll into view (checked at 320, 390 and 430 px wide). It only works because it's picked by default. Choose another talking game and you can't go back. | One line of CSS. |
| 3 | **Old Maid can be beaten by always taking the left-hand card** | Hands are stored in number order, so the Queen is always near the right. Always taking the left card loses 27% of two-player games instead of 50%, and 16% of four-player games instead of 25%. | Shuffle the hand after every change. |
| 4 | **Two people with the same name break the game** | "Jon" twice puts Jon in the turn order twice. The second hand overwrites the first, those cards leave the game, and Jon gets two turns. From the code, a phone that reconnects before its old connection dies can do the same. | Give each phone its own ID. Merge a reconnecting phone, and make a real namesake pick another name. |
| 5 | **Leaving poker doesn't take you out** | You're dealt into the next hand and the table waits for you. | Take the player and their chips off the table when they leave. |
| 6 | **Rejoining poker can wipe your chips** | A bank of 5,000 went back to 1,010 on rejoining a table left earlier. | Same fix as 5, and only save chips for hands you played in. |
| 7 | **Games start with too few or too many players** | Big Two starts with one player. Its rules also deal to five or six when the limit is four, because Play Again skips the limits. | Set a minimum for every game and share one check between Start and Play Again. |

### Found by reading the code, not reproduced

- **One away player stalls most card games.** If they have a legal move, everyone waits until the host ends the game. This matters most of anything on this list at the table.
- **Crashes leave no trace.** The "Something crashed" screen throws the error away, so your oldest open bug can't be diagnosed. The home and TV start screens have no crash screen at all.
- Scribble Whispers tells latecomers "you're in from the next one", but they never join. They also see reaction buttons that do nothing.
- Old Maid sticks if the first player's opening hand is all pairs. It came up in 5 of 20,000 two-player deals.
- Go Fish's winner screen names only one player on a tie.
- After someone takes over as host, the old host can return and there are two.
- Knockout Whist has no guard against two phones finishing the same round.
- Sound may not come back after a phone call on an iPhone.
- Free Play: two people drawing at the same instant can get the same card (already in your todo list).

`npm audit` reports 13 problems, two critical. All are in the build tools and none are in what the family downloads. They still need updating.

## The plan

Each phase is its own branch with a preview link, so you can try it before it goes live. Each one leaves the app working.

### Phase 1: fix what's broken

- Fix bugs 1 to 7, starting with the vanishing cards.
- Record crash details and show them on the crash screen, so the next one can be screenshotted.
- Fix the small ones: Scribble latecomers, the Old Maid stuck start, Go Fish ties, two hosts.
- Update the build tools.

**Done when:** each fix has a test that failed before and passes after.

### Phase 2: a safety net

- Add Vitest and an `npm test` command, reusing the pretend Liveblocks in `scripts/`.
- Test every game's rules: dealing, legal moves, scoring and endings, plus random full games checking that no card is lost or duplicated.
- Add a few multi-phone browser tests: join, start, leave, rejoin, lose signal, take over as host, and open the TV.
- Run lint, tests, build and the spoiler check on GitHub for every push.

**Done when:** a broken rule can't reach the live site without something going red.

### Phase 3: get the reuse back

In this order:

1. **Move the rules out of the screens** for Go Fish, Crazy Eights, Snap, Old Maid, Sevens, Knockout Whist, Shithead and Big Two. The other games already work this way.
2. **One set of small helpers.** Today there are six shuffles, six copies of `keysOf`, five of `isRed`, three clocks and three hold-to-peek cards.
3. **One kit for talking games:** rounds, scores, waiting list, "move on without Sam", live reveals and the final screen. All six do these separately.
4. **One shell for card games:** top bar, turn banner, messages, opponents, suit picker and loading screen.
5. **Split `registry.js`** (723 lines) so each game has its own file with its settings and rules text.
6. **Split `App.css`** (5,088 lines) into shared styles plus one file per game. Only about a dozen styles are unused, so this makes it easier to work on, not much smaller.
7. **Load each game when it's picked.** Today every phone downloads all 18 up front (284 kB compressed).
8. Delete the leftovers: `instruction.md`, unused Vite images, and the template `index.css` rules.

I'd leave the storage layout, effects, sounds and TV design alone. They work.

**Done when:** adding a game means a rules file, a screen and one registry entry, with no copying.

### Phase 4: rewrite the docs

| File | What it becomes |
|---|---|
| `readme.md` | What the app is, how to play, run, test and release it |
| `claude.md` | About 100 lines: the rules that matter and where to look |
| `docs/architecture.md` | Rooms, shared data, who's in charge, bad signal, the TV |
| `docs/adding-a-game.md` | A step-by-step recipe, checked by following it |
| `docs/games/` | One short page per game: house rules and why they were chosen |
| `docs/todo.md` | The todo list, moved out of `src/assets`, with finished items removed |
| `docs/how-it-started.md` | Joshua's original guide, kept as it was |

### Phase 5: improvements

My order, best value first:

1. **Deal with away players.** The host can skip them, play for them or hand them to a bot. Add a poker turn timer.
2. **Get back in by itself.** A reloaded phone returns to its game with no taps.
3. **Let latecomers join** talking games at the next round.
4. **Keep drafts.** A half-finished Scribble drawing survives a reload, as Dodgy Note already does.
5. **Easier to use:** make cards proper buttons for screen readers, and let Enter join a room.
6. **Bots for more games**, once the rules are out of the screens.
7. A "what did we play" history: wins per person across nights.

I would **not** add another game until phase 3 is done. That's how it got like this.

## Decisions for you

1. **Same names:** make the second Jon pick another name (my pick), or rename them "Jon 2" automatically?
2. **Going live:** `claude.md` says finished work goes straight to the live site. For this tidy-up I'd rather you try each phase on a preview link first. OK?
3. **Who is `claude.md` for?** It tells Claude to talk to an 11-year-old and stop for a test after every step. I'd write it for you as maintainer, with a short section for when Joshua is driving.
4. **Away players:** is fifth place right, or should it move into phase 1? If it happens on most game nights, move it up.
