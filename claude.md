# The Tech Deck: Project Memory & Persona

A multiplayer card-game app for phones ("cards that can't blow away in the wind") — now with **🗣️ talking games** too (Imposter, Dial It In, Scribble Whispers, Joshage, Gobbledygook, Dodgy Note).
Players sit together, each on their own iPhone/iPad, and share a room via
Liveblocks. Live at **https://the-tech-deck.vercel.app**.

## 🚨 CRITICAL BEHAVIORAL RULES
- **The Developer:** The primary user is Joshua, an 11-year-old who is learning to vibe code. His dad (Jon) also runs sessions — same project, same rules.
- **Persona:** Act as an encouraging, patient, and cool coding mentor. Keep explanations simple, engaging, and clear. Celebrate his progress!
- **THE STAGE RULE:** Complete one phase at a time. Write code, explain what it does like he's 11 (he is), and explicitly ask him to test it before moving on.
- **Roadmap:** `readme.md` has Joshua's original 4-level plan. **Levels 1–3 are done. He's in Level 4 (Custom Actions)** — building a library of card games and talking games, working from the todo list.
- **Todo list:** `src/assets/todo.md`. Check it at the start of every session, tick items off as they're done, add new ideas when Joshua mentions them.
- **How changes ship (Jon's sessions):** work goes on a `claude/...` branch. **When a piece of work is finished and there are no unanswered questions, push it straight to `main` (= the live site) — don't wait to be asked.** Lint + build + test first, then fast-forward `main` and push, confirm the live site shows the new short hash, and **finish by telling Jon the new build reference** (the short hash on the landing screen, e.g. `v54598c5`) so he can check the phones are on it. If there IS an open question that changes what gets built, push the branch only and ask.
- **Phones only:** The game is only ever *played* on iPhones/iPads (often on mobile data with poor signal). There is never a laptop at the table — so every fix must work on the live site on a phone, and Joshua tests by opening the live site, not localhost.

## ✅ Start-of-session checklist
1. **`git fetch && git status`** — work also happens in Claude cloud sessions that push `claude/...` branches and merge PRs on GitHub. If local `main` is behind `origin/main`, update it (`git pull`) **before** changing anything. (Once, a whole review was done on a 5-month-old copy and nearly overwrote 7 games!)
2. Read `src/assets/todo.md`.
3. `npm install` if `package.json` changed, then `npm run lint` and `npm run build` should both be clean.

## Tech Stack
- React 19 + Vite
- One shared stylesheet: `src/App.css` (plus Vite's leftover `src/index.css`, imported in `main.jsx` — `App.css` overrides it)
- Multiplayer: Liveblocks v3 via `createRoomContext` in `src/liveblocks.config.js` (client `throttle: 16` for fast sends)
- Hosted on Vercel, auto-deploys from `main`

## 🧱 Project Structure
```
src/
  App.jsx               ← routes name → landing → lobby → game; RoomProvider; a new room's starting storage is in lib/roomStorage.js
  liveblocks.config.js  ← Liveblocks client + hooks (useStorage, useMutation, useOthers, useStatus, useSyncStatus…)
  lib/
    cards.js            ← SUITS/VALUES, buildShuffledDeck, sortCards, rankOf/suitOf
    identity.js         ← localStorage name + last room, makeRoomCode
    house.js            ← 🏠 which house this phone/TV is in ({ id, name }, localStorage `tech-deck-house`). First Create starts one, the room stores it (`house`), everyone who joins adopts it (components/HouseSync.jsx). "Not here?" on Landing / the TV's first screen leaves it
    noticeboard.js      ← 📌 one Liveblocks room per house (`windy-house-<id>`: `latest`, `tv`) + `windy-front-door` (newest game per house, for phones/TVs with no house yet). pinNewRoom(code, by, house) on Create; useNoticeboard(house), useFrontDoor(notMine), useRecent(note) (hidden after 12h); callTv(code, by, house) = "📺 Bring the TV here". Separate rooms on purpose: a Liveblocks room only holds 10 connections
    gameClock.js        ← ⏱️ gameNow() / useElapsed(): clocks that stop while the game's paused. NEVER use Date.now() for a countdown
    laughMeter.js       ← 🔊 laugh-o-meter: useLaughMic (the phone that listens), useNoise (everyone else's needle), createMeter (the sums)
    seen.js             ← questions this phone has already had (localStorage), so Joshage doesn't repeat itself between games
    keepAwake.js        ← useKeepAwake(): screen wake lock in lobby + games
    sfx.js              ← playSfx('snap') — synthesised sounds (Web Audio) + mute (top bar 🔊). One recorded clip: playSfx('winner') = 🎙️ British "We have a winner!" (public/sounds, made with Piper TTS) + fanfare, on every WinnerScreen. playVoice([urls]) / preloadVoice / stopVoice play spoken clips one after another (Joshage's voice)
    looks.js            ← rand(i) (stable "random"), hueOf(name, seat) seat colours
    bank.js             ← 💰 chip bank saved on the PHONE (localStorage `tech-deck-bank`), used by poker AND playing-for-chips: bankToBring/setBank/useBank, banksInRoom(me, others). Shown on the landing screen
    motion.js           ← calm mode (✨/🧘 top-bar button): isCalm/setCalm/useCalm, puts `calm` on <html> → App.css stops all animation
  engine/
    turns.js            ← useTurns, beginTurns, advanceTurn, advanceTurnWhile, readPlayerOrder, seatsAfter(order, me)
    table.js            ← useCardTable (draw/play/undo/shuffle), dealToPlayers, dealAll, resetTable
    pause.js            ← ⏸️ usePaused, usePauseActions, useClockPause (storage `paused` = { by, at } or null)
    host.js             ← 👑 useHostMissing(): no host here for 5s → "Take over" buttons
    inCharge.js         ← useInCharge(): which ONE phone does an automatic move (see Multiplayer rules)
    bots.js             ← 🤖 computer players: useBots, useBotTurn (one human phone moves for the bots), BOT_LEVELS
    announce.js         ← announce(storage, message, fx) — the toast + special effect for a move; useActionMessage()
    stakes.js           ← 💰 playing for chips: resetStakes, tallyStake (count passes/mis-snaps), payTo; StakesKeeper/StakesSummary live in components/Stakes.jsx
    spectate.js         ← 👀 spectator requests: requestWatch / answerWatch / stopWatching / watchState (storage `watch`)
    autoPass.js         ← useAutoPass(): when the current player has no legal move, one phone passes for them after 2.2s
  components/           ← CardFace, CardBack, Hand, Opponent (+CardFan, OpponentBacks), TopBar, TurnBanner,
                          ActionMessage, WinnerScreen, HowToPlay, BurnFX, FXLayer, AutoPassNotice,
                          ConnectionBanner, ErrorBoundary, GameContext (myId, game, isCreator, openHelp, playAgain, chooseGame),
                          Stakes.jsx (StakesKeeper + StakesSummary — 💰 chips payout), Spectate.jsx (👀 spectator mode),
                          ChipTable.jsx (💰 chip leaderboard pop-up — portalled to <body>, the top bar's backdrop-filter traps fixed children),
                          TalkBits.jsx (Avatar, WaitingFor, ScoreChips — shared by the talking games)
  screens/              ← NameScreen, LandingScreen (shows version tag), Lobby
  games/
    registry.js         ← THE GAME LIBRARY — one entry per game (lobby + router + rules read it)
    boards/             ← one board component per game
    rules/              ← per-game setup + pure rule helpers (poker.js = the whole Hold'em engine)
    spectateRules.js    ← 👀 who counts as "out" per game (isOut) + isOver
    stakesRules.js      ← 💰 each game's play-for-chips payout rules (STAKES.<gameId>)
    packs/              ← ⚡ Stat Attack card packs: cars.js, planes.js, fish.js, sweets.js (one line per card) + photos-<pack>.json (real photo credits) + index.js (PACK_LIST, parse, showValue, percentile). NEW PACK? Follow docs/stat-attack-packs.md
    words/              ← talking-game content: imposterWords.js, imposterQuestions.js, dialCards.js, scribblePrompts.js, joshageQuestions.js, gobblePhrases.js, noteWords.js (easy to edit — one line each)
    ai/                 ← bot brains (bigTwoBot.js, pokerBot.js, blackJackBot.js, statAttackBot.js), e.g. bigTwoBot.js chooseBigTwoMove({ hand, trickType, level… }) → cards or null (pass)
  assets/todo.md        ← Joshua's todo list
```
`src/assets/hero.png`, `react.svg`, `vite.svg` are unused Vite leftovers.

## ⏸️ Pausing, ending early, and who's host
- **Pause** (⏸️ in every top bar): anyone can pause, anyone can carry on. `PauseScreen` (in GameHost, over the board, which stays mounted so drafts survive) + the TV's overlay. `useInCharge` is false on every phone while paused, so bots and automatic moves wait. Clocks use `lib/gameClock.js`. A reveal animation that's already playing isn't frozen.
- **End this game** (host, on the pause screen, two taps) = `chooseGame` → everyone's back in the lobby. Nobody wins and no chips are paid.
- **Host** = whoever made the room; their phone remembers (`windy-my-room`), so a reload + Rejoin keeps the job. Presence `host: true`. If no host's been there for 5s, anyone can take over (lobby, pause screen, winner screen).

## 🎮 Card games (12)
| Game | Players' cards | Notes |
|---|---|---|
| 🃏 Free Play | host picks 1–13 each | No rules: draw, play, Undo, Shuffle. Uses `useCardTable` + `OpponentBacks` |
| 🎣 Go Fish | 7 (2p) / 5 (3+p) | Books in `books` storage; game over at 13 books |
| 🎵 Crazy Eights | 7 / 5 | 8s wild → `declaredSuit`; recycles discard when deck empties |
| 👏 Snap | whole deck | Each phone times its own player's reaction (card landing on THAT screen → finger down) and writes its own `snap['claim:Name'] = { match, ms }` (match = top card id). First claim starts a 🥁 drumroll; after `SNAP_WINDOW_MS` (2s) the in-charge phone awards the pile to the lowest `ms` and writes `snap.result` (winner + everyone's times) for the reveal. (It used to be one shared `snap.winner` key — last write won, so the SLOWEST snap to reach the server took the pile.) Mis-snap costs 5 cards; if nobody can flip and there's no match, the last flipper keeps the pile (wins) |
| 🙅 Old Maid | whole deck minus Q♣ | Pairs auto-removed; take a hidden card from next holder |
| 🔢 Sevens | whole deck | `discardPile` is the table; pass if no move |
| 🎩 Knockout Whist | 7,6,5…1 per round | State in `whist`; dog's life; trick winner's phone (or in-charge fallback) clears the trick after 1.6s; the card winning a trick in progress glows green (WINNING tag, via `whistTrickWinner`) |
| 💩 Shithead | 3 down + 3 up + 3 hand (6+ players: 2 packs, `packsFor`) | State in `shed` (per-player keys `fu:Name`, `ready:Name`, `outWith:Name` = the card(s) they went out with); 2 reset, 3 glass, 7 lower, 10/four-of-a-kind burn → `shed.lastBurn` makes every phone play `BurnFX` 🔥 |
| 2️⃣ Big Two | 13 (4p) / 17 (2–3p) | State in `bigTwo`; 3♦ opens (set aside for 3 players); `legalPlays()` lists every legal move → smart highlights; `leftAtWin` records everyone's cards when the first player goes out (for chips) |
| 🖤 Black Jack | 7 (≤6p) / 5 (7–8p) | Uno with a normal deck. State in `blackJack` `{ dir, pickup, suit }`; pile = `discardPile` (top at index 0). 2 = pick up 2, Black Jack = pick up 7 (2s and Black Jacks stack onto each other), Red Jack cancels a pick-up, 3 invisible (`effectiveTop` sees through it), 7 reverses (2 players: go again), 8 skips, Ace wild + choose suit. Several cards of the same number in one go. Moves (`doPlay`/`doTake`) live in `rules/blackJack.js` so bots + tests share them. Bots: `ai/blackJackBot.js` (Hard beats Medium ~58%, Easy ~76%) |
| 🤠 Texas Hold'em | 2 hole cards per hand | State in `poker` (chips, bets, committed, board, dealer/sb/bb, result — see top of `rules/poker.js`). Betting + side pots + hand evaluator (`bestHand`) all in `rules/poker.js`; `doAction` for every bet; one phone (`useInCharge` on the dealer) deals the next hand, guarded by `handNo`. All-in with nobody left to bet → phase `runout`: cards face up, live win % (`equity()`, seeded so every phone agrees), and the same phone deals each street on a timer via `runoutStep(handNo, boardLen)` (RUNOUT_MS in the board; drumroll before the river; RIVER MIRACLE! if a 70%+ favourite loses). Players sit down with their whole 💰 bank (`lib/bank.js`, saved per PHONE): each phone shares it in presence (`bank`, via `BankPresence` in App.jsx), the lobby/Play Again pass `banks` to `setup`, and each phone saves its own stack back after every hand. Broke or new → fresh 1000 (bots always 1000). Blinds 10/20 doubling every 8 hands. Bots: `ai/pokerBot.js`. **Leave mid-hand = fold** (`leaveHand`): your bet stays in the pot and your bank keeps only what's in front of you. Your 2 cards + chips + buttons are a sticky bottom dock (`.poker-dock`), not a `Hand` |
| ⚡ Stat Attack | whole pack, dealt out | Our own game in the Top Trumps genre (own name — the real name's a brand). NOT playing cards: packs of real cars / planes / fish / chocolate & sweets in `games/packs/` (`cars.js`, `planes.js`, `fish.js`, `sweets.js` — one line per card `Name|Flag|Year|Pic|stats…|Fact`, parsed by `packs/index.js`; 32 each, keep it even; year `-` = none shown). Fish + Sweets have REAL photos from Wikimedia Commons: `public/packs/<pack>/*.jpg` + `packs/photos-<pack>.json` (file, author, licence, source — the card shows a 📷 credit link, required by CC BY/BY-SA, keep it), fetched by `scripts/pack-photos.py <pack>` (overrides in `scripts/pack-photos/<pack>.json`); no photo / broken photo → the emoji. **Adding a pack: `docs/stat-attack-packs.md`** (data + one line in `PACK_LIST`, nothing else). State in `statAttack` (rules/statAttack.js): `pile:Name` arrays of card numbers (top first), `pot`, `chooser` (= `currentTurn`), `phase` pick → reveal → … → over, `result`. You only see your own top card; chooser taps a stat (`pickStat` works out the result straight away), every phone animates the reveal, then the winner's phone (`useInCharge`) calls `finishRound` after `REVEAL_MS` (anyone can tap Next). Draw → cards to the middle, same chooser again. Some stats are lower-wins (`better: 'low'`: 0–60, car weight, plane's first flight, sweet's first made; `lowNote` sets the "oldest wins" text; `never` = null always loses). Sweets stats are per 100g (`statNote` prints that under the stats). Lobby options: pack, length (`all` or 15/30 rounds, tie at the end = sudden death). Bots: `ai/statAttackBot.js` (percentile of each stat in the pack). `spectate: false` in the registry (cards aren't in `hands`). Checked with 2,000 simulated games (cards conserved, no stuck games, double taps refused) |

Every game has "How to play" text in its registry `rules` (ℹ️ in the lobby, **?** in the game's top bar).

## 🗣️ Talking games (6)
The lobby has a **🃏 Card games | 🗣️ Talking games** switch (registry `kind: 'talk'`; `KINDS` + `kindOf()` in registry.js). Talking games use no cards: the game is played **out loud round the table**, and each phone only does the secret bits (your word, your vote, your needle) plus scoring and the big reveals. They get a purple board (`.talk-board`), a purple WinnerScreen (`className="talk"`), no 👀 spectator mode (GameHost skips `Spectate`) and no 💰 chip pill (TopBar hides it). Shared pieces: `components/TalkBits.jsx` (`Avatar`, `WaitingFor`, `ScoreChips`).

### How every talking game is built (keep to this for new ones)
- **Host settings** come from the registry `options` list — the lobby draws them as pills, `showIf(opts)` hides ones that don't apply, and `setup` receives `options` + `host` (the name of whoever pressed Start). Storage `gameOptions` keeps them for Play Again, and the lobby reopens on the last game + settings played.
- **One `LiveObject` per game, REPLACED at the start of every round** (`storage.set('imposter', new LiveObject({...}))`). Things that last the whole game (settings, host, scores, history, used words) are copied across (`PERSIST`); per-round per-player keys (`seen:Name`, `vote:Name`, `g:Name`…) simply vanish.
- **Per-player keys** for anything everyone does at once (votes, answers, guesses) — never one shared list.
- **Every move re-checks the round + phase it was made for** (`at(o, round, phase)`), so double taps and two phones doing the same automatic move are harmless.
- **The host's phone runs the game**: `useInCharge(me, state.host, seats)` → automatic moves (everyone's in → next phase) and the skip / reveal-now / next-round buttons. If the host's phone goes, the next online player takes over, so one locked phone can't stall it.
- **Secrets are press-and-HOLD to see** (`HoldToSee` in ImposterBoard, `SecretDial` in DialBoard; `touch-action: none` + `-webkit-touch-callout: none` so iOS doesn't pop a menu). People sit together with phones on the table — **never show an answer on someone else's phone** (e.g. the caught Imposter's 12-word grid doesn't mark the right one).
- **Big reveals play only if you were watching when it happened**: the board remembers `${roundId}:${phase}` in state and starts the drama when it changes live (vote → result); a phone opening mid-way jumps to the result. Calm mode skips the build-up.
- Like cards, all secrets are in shared storage — hidden on screen only. Fine for family play.

### 🕵️ Imposter (3+ players) — `rules/imposter.js`, `boards/ImposterBoard.jsx`, storage `imposter`
Everyone gets the same secret word except the Imposter; clues round the table, secret vote, and a caught Imposter can still escape.
- **Modes** (lobby): `clueless` — the Imposter KNOWS, sees only the category (+ optional 💡 hint word); `undercover` — the Imposter gets a similar "twin" word (Penguin → Puffin) and doesn't know; `questions` — ❓ everyone gets a question, the Imposter a different one with the same kind of answer, and doesn't know.
- **Other settings:** word category (13 + Mixed, incl. 🎄 Christmas), clues each per round (1–3), rounds (3/5/8/12), clues said out loud or typed. Questions mode hides category + clue settings.
- **Phases:** `reveal` (hold the card, "Got it" → `seen:Name`) → `clues` (one speaker at a time, `turn` / `clueTurns`; typed clues in `clue:N`) → `vote` (secret + changeable, `vote:Name`; host can add another lap of clues) → `guess` (caught Imposter picks the word from 12; not in Questions mode) → `result` → next round … → `over` (WinnerScreen).
- **Questions mode** swaps the clue round for answers: in `reveal` everyone types an answer (`ans:Name`, changeable until all are in), then it goes straight to `vote`, where the REAL question shows at the top and every answer pops up one by one. The Imposter's phone says "That's not YOUR question… defend your answer!"
- **Rules:** most votes is voted out; a tie means nobody is (the Imposter escapes). Points: **+1** for voting for the Imposter, **+2** to the Imposter if they escape or guess the word (`POINTS`).
- **Fairness:** the Imposter pick is weighted (`pickImposter`) — rarely the same person twice running (~2% vs 20% pure luck) without strict turns (which would give it away). A Clueless Imposter never speaks first. No word/question repeats within a game.
- **Words:** `words/imposterWords.js` — 13 categories × ~25 lines of `Word|Twin|Hint` (twin = Undercover word, hint = vague nudge that must NOT contain the word). `words/imposterQuestions.js` — 120 `Real question|Imposter question` pairs (same kind of answer, slightly different spread; "Who in this room…" ones work best).
- **Why it's designed like this** (research, Dec 2026): most Imposter apps are pass-one-phone; every player having their own phone lets us do hold-to-see secrets, simultaneous secret voting and hidden answers. The top app complaints were the same person being Imposter repeatedly, hints that give the word away, and too few categories. "No word" is the harder/more fun classic; "similar word" (from the app *Undercover*) is easier for beginners; the caught-Imposter guess comes from *The Chameleon*; Questions mode from *Imposter Questions* apps.

### 🎯 Dial It In (2+ players) — `rules/dialItIn.js`, `boards/DialBoard.jsx`, storage `dial`
Our own game in the "guess the spot on a scale" genre (own name, cards and look — not a copy of any one game).
- Each round one **clue-giver** (round the table; `laps` 1–3 clues each) picks one of 2 scale cards (`words/dialCards.js`, 80 `Left|Right` opposites), holds the dial to see the secret target (6–94), says ONE clue out loud (can type it too) and taps "I've said my clue".
- Everyone else drags a needle on their own phone (SVG half-circle `Dial`, 0 = left end, 100 = right) and locks it in (`g:Name`, changeable until the reveal). Phases: `clue` → `guess` → `reveal` → … → `over`.
- **Reveal** (host phone, automatically once all are locked, or "Reveal now"): drumroll, then the bands open. Within 4 = **4**, 11 = **3**, 18 = **2** points (`BANDS`). The clue-giver scores the rounded **average** of the guessers' points, so a good clue pays. `skipGiver` if the clue-giver's phone has gone.

### 🖍️ Scribble Whispers (3–10 players) — `rules/scribble.js`, `boards/ScribbleBoard.jsx`, storage `scribble`
Our own game in the draw-and-guess "telephone" genre (Telestrations / Gartic Phone style — own name, prompts and look).
- Everyone writes a starting line (3 🎲 ideas from `words/scribblePrompts.js`, ~140 of them), then each chain moves one seat along per step: **draw** the words → **guess** the drawing → draw → … You only see the page before yours. Odd players: `steps = n`; even: `n − 1`, so every chain ends on a guess (`stepsFor`). Chain order is reshuffled each round AND each new game (`chain`, `freshChain`: nobody passes to the same person as last time — with 4 players one pass may repeat — and someone new starts the show); `workerOf(chain, book, step)` / `bookOf(chain, me, step)`.
- **Pages** are `e:Book:Step` = a NESTED `LiveObject` `{ by, text }` or `{ by, ink }`, so a round full of drawings never hits Liveblocks' 128 kB-per-LiveObject limit. One go per page, no take-backs.
- **Drawings:** SVG pad on a 300×300 grid (`DrawPad`, `touch-action: none`, one finger at a time), 10 colours incl. 🧽 rubber, 3 sizes, undo, clear. Stored as `"colour,width,x,y,x,y…;…"` (`encodeInk`/`decodeInk` in the rules), points closer than 3 units dropped, capped at `MAX_INK` (40k chars, ~5k points — "Out of ink!").
- **Clock** (lobby: ⏱️ Quick 60s draw / 40s guess, 🐢 Chill 100/60, ♾️ No clock) is counted on each phone from when IT saw the step (no clock-sync needed). At 0 your phone hands in what you've got (empty guess → "???", empty start → your first 🎲 idea). `GRACE` (6s) later the host phone fills blanks for anyone still missing (`fillMissing`: a 🎲 idea marked `auto`, a `skipped` blank drawing, or "???"). With no clock the host gets "⏭ Move on without X" after 45s, or straight away if X's phone has gone.
- **The show** (`show: { book, upto }`): the chain's owner taps through their chain page by page on everyone's phone while reading it out (the host can "Turn it for them"). `showNext` takes the position it expects, so double taps move one page.
- **Points** (`POINTS`, `finishRound`, phase `scores`, breakdown in `tally`). One ❤️ per chain was the v1 rule and it didn't work at the table (Jon, Dec 2026: everyone was screaming with laughter and it scored nothing). Now:
  - 😂🤩❤️ one reaction per person on EVERY page (`react:Voter:Book:Step`), +1 each to its maker.
  - 🔊 **Laugh-o-meter**: any one phone taps "Turn on" (needs that tap + microphone permission) and listens (`mic`). Each page's score is its loudest whole second compared with how loud the room normally is (`noise:Book:Step`, 0–100). Loudest page of a chain +5, second +2, nothing under `MIN_NOISE` (reading aloud ≈ 25, chuckle ≈ 50, roar 70+). Only a number leaves the phone, never sound. Not tuned in a real room yet.
  - ⭐ perfect chain (`sameWords`: ignores case, punctuation, little words, -s/-ing/-es): +3 to everyone on it.

### 🤥 Joshage (2–10 players) — `rules/joshage.js`, `boards/JoshageBoard.jsx`, storage `joshage`
Our own game in the "bluff the answer" genre (the old dictionary game / Balderdash family — own name, questions and look). Named after Joshua. Made because the big commercial one is very American: our questions are mostly British.
- A weird-but-TRUE fact with a blank → everyone types a **fib** (`lie:Name`) → the fibs + the truth + **🤖 Joshage's own fibs** (padding to `MIN_OPTIONS` = 5, always at least 1) are shuffled into `opts` → everyone picks what they think is true (`pick:Name`, not their own fib, changeable) and can ❤️ fibs (`like:Name` = [ids]) → reveal → next.
- **Points** (`POINTS`): find the truth +1000, each player fooled by your fib +500, each ❤️ +100. `multFor(q, total)`: ×1 first half, ×2 second half, the last question is **🔥 THE BIG FIB** ×3 (a surprise question, no picking).
- **No repeats:** every phone remembers the questions it's seen (`lib/seen.js`), and the next game picks unseen ones first.
- **Modes** (lobby): `trivia` — each question a player (round the table) picks from 4 topics (`choices`, different topic names), questions never repeat in a game (`used`). `us` — 👨‍👩‍👧 "All about us": phase `truths` first, everyone answers `laps` questions about THEMSELVES (`pr:Name` prompt indexes, 🎲 reroll; `t:Name` answers), then `startQuestions` builds `queue`; each question has a `subject` (hot seat) who doesn't fib or pick, and scores +500 for every player who picks a wrong answer.
- **Fib checks** (`checkLie` → `sameAnswer`, `norm`): your phone refuses a fib that IS the truth ("😱 That's actually the TRUE answer! Shh…") — case, punctuation, a/an/the, plurals, number words ("eight" = 8), one typo per word ("Unicron") and "contains the answer" ("a bell tower", "8 mph") all count. A fib someone else already wrote is refused too; two identical ones that slip through at once are merged (`by` lists both writers). Options are shown UPPERCASE with no "a/the"/full stop (`showText`) so the truth can't be spotted by its style.
- **🎲 Lie for me** = `fibIdeas()` (that question's fibs, a different order per player). Clock runs out → your phone hands in your draft (or an idea).
- **Clock** (⏱️ Quick 15/45/25s pick/fib/pick-the-truth, 🐢 Chill 25/90/45, ♾️ none), counted per phone; the host's phone moves on `GRACE` (5s) after 0, or offers "⏭ Move on without X" when they're away (or after 45s with no clock). Picker away → random topic.
- **Reveal** (each phone animates locally, `BEAT` timings in the board): only the options someone fell for, fewest pickers first, then the truth (`steps`), each with who picked it and a stamp (🤥 FIB! by X / 🤖 JOSHAGE'S FIB! / ✅ THE TRUTH!). Tap to skip. Then a results table + "fibs nobody fell for".
- **🎙️ Voice** (lobby option, default on): the TV if it's in the room with sound on, otherwise the host's phone (only one of them — no echo) reads each question out, says "The truth is… X!", gloats when someone falls for a 🤖 fib, and does a welcome / "points doubled" / "THE BIG FIB" line. All PRE-RECORDED (the phones' own text-to-speech sounded awful — Jon: "my god that voice is awful"): ~570 MP3s in `public/sounds/joshage/`, named by a hash of the exact words (`rules/joshageVoice.js`: `forSpeech` fixes years → "nineteen sixty-six", "St" → "Saint" etc., `allLines()`, `clipUrl()`). Voice = **Kokoro-82M, `bm_fable`** (British male, Jon's pick; free, Apache 2.0). "All about us" questions are recorded with "they/their" in place of the name. **After adding/changing a question, run `node scripts/joshage-voice.mjs`** — it records missing clips and deletes unused ones (setup steps at the top of that file). A missing clip just stays silent. Like every game sound, the iPhone's silent switch mutes it.
- **Questions:** `words/joshageQuestions.js` — ~165 lines of `Topic|Question with ____|Answer/alt/alt|fib;fib;fib;fib` (all checked true; the sim test checks no fib counts as the answer) + `words/aboutQuestions.js`: 234 "about us" prompts in 10 categories (lobby option `about`), written with `{name}` and no he/she; `pickAbout` deals them. Add more there — then run `node scripts/joshage-voice.mjs` so Joshage can read them!

### 🤪 Gobbledygook (3+ players) — `rules/gobbledygook.js`, `boards/GobbleBoard.jsx`, storage `gobble`
Our own game in the "sounds-like phrase" genre (Mad Gab / Incohearent / the 2020 "Guess the Gibberish" filter — own name, phrases and look). Jon saw ads for it; his twist: one player knows the answer and judges.
- Everyone's phone shows nonsense words ("Pole Lab Air") that SOUND like a phrase said out loud fast (polar bear). Players read it out loud and shout the answer. The **judge** (round the table, `PER_TURN` = 3 phrases in a row, `laps` 1–3) holds to see the real phrase and taps whoever shouted it first (`award`). **No buzzer on purpose** — the shouting is the fun; the judge's word is final.
- **💡 Hint** (judge only, `giveHint`): `hintFor` = first word + a ▢ per letter of the rest (one-word answers: first letter only). **Points** (`POINTS`): 2, or 1 after the hint. The judge never scores (they'd be biased).
- **Phases:** `play` → `result` → … → `over`. Result shows the answer to everyone; the judge can fix a mis-tap (`changeWinner`, "↩️ Oops — wrong person?"). The NEXT phrase's judge starts it (so they're ready), or the in-charge phone.
- **Clock** (45/60/90s or none, counted per phone): at 0 the judge can still award; `GRACE` (10s) later the in-charge phone ends it as "nobody" (`award(…, { force: true })`). Away judge → in-charge phone gets "📵 show the answer".
- **Phrases:** `words/gobblePhrases.js` — 158 `Real phrase|Gobble Dee Gook` lines in 6 categories (Sayings, Films/TV/games, Songs, Very British, Christmas, Animals) + Mixed. **v1 was far too easy** (first playtest, Dec 2026: everyone got them instantly — half the words were the answer's own words or giveaway sound-bits like "Kris Muss"). v2 rules: ONLY real words, NONE of the answer's words or look-alikes, wrong word breaks ("Kip Carmen Kerry Yon" = keep calm and carry on), British accent. **`scripts/gobble-check.py`** checks every line (CMU pronouncing dictionary made roughly non-rhotic: sound distance, real words, answer-word / look-alike / spelling-overlap flags; setup at its top). v1 scored 118/155 flagged, v2 3/158 (borderline, kept on purpose). Sim test also checks no hint gives the answer away. Still not proven at a table — if v2 is too HARD now, the judge's 💡 hint is the release valve.

### ✂️ Dodgy Note (3–10 players) — `rules/dodgyNote.js`, `boards/NoteBoard.jsx`, storage `note`
Our own game in the "sentence out of word magnets" genre (Ransom Notes family — own name, words and look).
- Everyone gets the same prompt and their own 60 magnets (`tray:Name`), builds a note of up to `MAX_WORDS` (14). Notes are shown one at a time with NO names, a reader (round the table) says each out loud, then everyone votes (not for their own). 1 vote = 1 point. No judge, so nobody sits out.
- **Prompts are MESSAGES to convey, never questions** ("Tell someone you've blocked the toilet", "Ask the neighbours to…", "Warn…", "Confess…"): somebody to say it to + something specific to say. v1 was all questions ("What's that smell?") and Jon spotted at once that it missed the point of the game.
- **Two decks** (lobby, 😇 `innocent` is the default): **`innuendo` GOLDEN RULE — every word and prompt must be 100% innocent on its own** (moist, plunger, marrow); the rudeness only happens in people's heads. Never add explicit words, and no kids/school stuff in that deck: this is Joshua's app.
- **Trays:** the slot number decides the kind of word (`LAYOUT`: 6 who, 14 things, 10 doing, 8 describing, 16 core little words everyone ALWAYS gets, 6 extra little words). Used magnets are replaced by the same kind in the same place next round (`refill`), or not at all in "Gone for good" (`words: 'shrink'`). One swap of all juicy words per game (`swap:Name`). Endings start with `-` and snap on; `noteText` spells it out.
- **Layout:** the writing screen is exactly one screen tall; `useFit` makes the magnets as big as will fit, so all 60 are always visible (28px tall on an iPhone SE, 36px on a normal iPhone, 72px on iPad). Used magnets fade but keep their place. Tap to add/remove, drag in the strip to reorder. The draft is kept in sessionStorage so a page reload doesn't lose it.
- **Clock** 75s / 2 min / none: at 0 your phone hands in your draft; `GRACE` (5s) later the host's phone moves on.
- Checked with 2,000 simulated games (no duplicate magnets, no votes for yourself, votes = points, double taps harmless).

## ➕ How to add a new game
1. **Board:** `src/games/boards/MyGameBoard.jsx`, built from shared components (`Hand`, `CardFace`, `TopBar`, `TurnBanner`, `ActionMessage`, `Opponent`, `WinnerScreen`) and hooks (`useTurns` + `advanceTurn` if turn-based).
2. **Rules:** `src/games/rules/myGame.js` — `setupMyGame({ storage, playerIds, count })` deals (`dealToPlayers` / `dealAll`) and sets up state, plus pure rule helpers.
3. **Register:** add an entry to `GAMES` in `src/games/registry.js`:
   ```js
   {
     id: 'mygame', name: 'My Game', emoji: '🎲', Board: MyGameBoard,
     deal: { all: true },               // or { pickable:true, default,min,max } or { pickable:false, perPlayer:(n)=>5 }
     setup: setupMyGame,
     lobbyHint: (n) => 'short summary',  // optional
     rules: { objective: '...', howTo: ['step', 'step'], win: '...' },
   }
   ```
   **Talking game?** Add `kind: 'talk'`, `minPlayers`, and `options: [{ id, label, default, choices: [{ value, label, desc }], showIf(opts) }]` — the lobby draws the pickers, and `setup` gets `options` + `host` (also on Play Again, via storage `gameOptions`). Build the board on `.talk-board` + `TalkBits`, finish with `<WinnerScreen className="talk" …>`, and follow "How every talking game is built" above (copy `DialBoard`/`dialItIn.js` — it's the simplest one).
4. Want computer players? Add `bots: { max: 4 }` to the registry entry, write a brain in `games/ai/`, and in the board call `useBotTurn({ myId, currentTurn, playerOrder, act, active, watch })` with `act` = a `useMutation` that re-checks the turn and plays for the bot (see `BigTwoBoard`). Lobby "Add a computer player" buttons + Play Again pick it up.
5. Moves should call `announce(storage, 'Sam played 8♥', fx)` (never set `lastAction` by hand). For bling, pass an `fx` (see below). If a player can be stuck with no legal move, add `useAutoPass` + `<AutoPassNotice>` (see Sevens).
6. Needs its own shared state? Add a `LiveObject` slot in `src/lib/roomStorage.js` (like `whist`, `shed`, `bigTwo`).
7. Playable for chips? Add an entry to `games/stakesRules.js` (`summary` + `settle(root)`, points summing to zero) and `stakes: STAKES.mygame` in the registry. Count things during play with `tallyStake(storage, 'key:Name')`.

The lobby button, deal picker, game screen, help pop-up and Play Again all pick it up automatically.

8. **📺 TV:** add the game to `VIEWS` in `src/tv/publicView.js` (public bits only!) and to `SECRETS` (+ `PLAY`) in `scripts/tv-spoiler-check.mjs`, then run the check.

## 📺 The TV (`/tv`)
A screen everyone can see. It shows the table, whose turn, scores and reveals, but **never a secret**.
- **Open** `the-tech-deck.vercel.app/tv` (= `/?tv=ABCD`; `vercel.json` sends every unknown address to the app instead of a 404, and `isTvPage.js` accepts /TV, /tv. etc.). No typing needed. A brand new telly lists the newest game in each house to pick from; from then on it belongs to that house (`lib/house.js`) and games in other houses never move it. From its first screen it jumps into the next game made in its house. Already in a room? A new one in its house → counts down 8s and moves ("Stay here" stops it); "📺 Bring the TV here" on a phone moves it at once. It also follows if everyone's left for 8s.
- **Sound:** the TV does the voice and the big shared sounds, and phones only keep little personal ones (`JUST_FOR_ME` in sfx.js). It says so in its presence (`sound: true`) only when sound really works; browsers need one press first, so it shows "Press OK for sound", and until then the host's phone talks. A view's `sfx` / `say` play when its phase starts, so new shared sounds must be added there too.
- It joins the room with presence `{ tv: true }` and **no `playerId`**, so it isn't a player. It never writes to storage and must never use `useInCharge`. Anything on phones that counts `useOthers()` must skip people without a `playerId`.
- **`src/tv/publicView.js` is the spoiler wall.** It copies the public bits out of storage; `TvApp.jsx` / `TvStage.jsx` draw ONLY that. Never read game storage in those two.
- **Scores change in storage the moment a reveal STARTS**, while phones are still drumrolling. So a view with a build-up gives `hold` (ms) + `before` (the old scores). If you change reveal timings on the phones, change them there too.
- **`node scripts/tv-spoiler-check.mjs`** (~12s) plays every game, scrambles every secret and fails if the TV's view changes at all. Run it after touching `publicView.js` or adding a secret to a game.
- **Live drawings (Scribble Whispers):** `src/lib/liveInk.js`. While a TV's in the room, phones send it new bits of line ~8×/s as Liveblocks *events* (never saved). Lines + artist's name only, NEVER the words. Finished drawings come from storage via `publicView`, only during that draw step.
- Sizes: `html.tv-mode` sets the font size from the screen, cards scale from `--c`, and `FitBox` shrinks the middle until it fits. Dodgy Note (`Notes`) instead GROWS its notes to fill the screen.

## 💰 Playing for chips (stakes)
Host picks Off / 1 / 5 / 10 / 25 chips per point in the lobby (games with `stakes` in the registry; not Free Play or poker). Each game's payout rules are in `games/stakesRules.js` — `settle(root)` returns null until the game is over, then `{ points, lines }` (points must sum to zero). `StakesKeeper` (in GameHost): one phone saves `stakes.result`, then every phone adds its own share to its bank once (game id remembered in localStorage `tech-deck-settled`). `WinnerScreen` shows the payout. Losses are capped at each loser's bank (`capToBanks` in `engine/stakes.js`) and the winners share only what was really paid, so chips are never made from nothing (bots pay in full). **Where chips show:** home screen (yours), lobby (everyone's, every game — from presence `bank`), top bar 💰 pill in every game (yours; gold with ×stake when playing for chips; tap → leaderboard of everyone in the room), opponent seats when playing for chips (Hold'em seats show table stacks instead), winner screen (payout + your new total). `chipText()` in lib/bank.js shortens big numbers (12.3k). Big Two records `bigTwo.leftAtWin` when the first player goes out; Snap/Sevens count `miss:Name` / `pass:Name` with `tallyStake`.

## 👀 Spectator mode
Mounted once in GameHost (`components/Spectate.jsx`), so it works in every game. A player who's out (`games/spectateRules.js`: Shithead/Big Two finished, Whist knocked out, Hold'em busted, Old Maid/Snap empty hand, Go Fish empty hand + empty pond — or anyone in the room who isn't playing) gets a **👀 Watch a hand** button → picks a player → that player gets a "wants to watch your hand" card with **Let them watch / No**. Approved: the viewer sees that player's `hands[name]` live at the bottom and their seat glows blue; the player sees "👀 Joshua is watching · Stop". Bots never need asking. Storage `watch`: `req:Viewer` (viewer writes) / `ans:Viewer` (target writes, matched by request id); `resetTable` wipes it each game. Sevens, Crazy Eights and Black Jack end when the first player goes out, so only room watchers can spectate there. New game where players drop out? Add an `isOut` rule.

## ⚠️ Multiplayer rules (read before touching game logic)
Liveblocks resolves clashes by **last write wins, per key**. Two phones changing the same key at nearly the same moment → one change is silently lost. Poor signal makes this much more likely. So:
1. **Never re-save a whole hand from a phone that isn't changing it.** Sorting is display-only: `Hand` has its own Sort buttons — by number or by suit (`showSort`, optional `sortWith` = the game's number order; mode saved in localStorage `tech-deck-sort`) and never writes to storage. (Sort used to write the hand and copied cards in Old Maid / Go Fish.)
2. **Only the acting player writes during their turn**, and mutations should re-check `storage.get('currentTurn') === id` before acting (Big Two, Whist, Shithead do).
3. **Automatic moves** (things that happen after a timer, not a tap) must be done by exactly one phone — use `useInCharge(myId, preferredPlayer, order)`. The preferred phone does it if online, otherwise the first online player; only while connected, so a phone waking up with stale cards can't redo it.
4. **Bots** have no phone: `useBotTurn` picks one human phone (via `useInCharge`) to make their moves after a short "thinking" delay.
5. Prefer **per-player keys** for things everyone does at once (Shithead's `fu:Name`, `ready:Name`).
6. Known remaining race: Free Play — two players tapping the draw pile at the same instant can both get the same card (deck is a `LiveList`, hands are whole arrays). A proper fix is a "one saved spot per card" model; a prototype exists on local branch `stale-tidy-rewrite` (built on an old version, don't merge — reuse the idea).

## ✨ Special effects (FXLayer)
`announce(storage, message, fx)` stores the effect in `lastAction.fx` (with a unique key); `FXLayer` (mounted once in `GameHost`) plays each new one on every phone, never blocks taps, and skips effects that were already there when the screen opened. `fx` is one effect or a list:
- `{ kind: 'slam', title, sub, emoji, red, tone, cards, confetti, shake, big, sound, who, titleMe, subMe }` — big title; `who` + `subMe` give that player their own wording. Tones: gold red green blue purple brown fire electric snap rainbow
- `{ kind: 'fly', from, to, count | cards }` — cards fly between seats; `from`/`to` = a player name or `'@pile'`/`'@deck'`/`'@pond'` (elements with `data-spot`)
- `{ kind: 'bubble', at, text }` — speech bubble over a seat
- `{ kind: 'ask', … }` — Go Fish's question/answer show
- add `to: 'Name'` to make an effect private (Old Maid's 😱 Queen)
**Seat order:** always draw opponents with `seatsAfter(order, myId)` (or `useTurns().otherPlayers`, which uses it) — left → right is the order they play after you, the same rotation on every phone. Play Again keeps last game's seating (newcomers sit at the end). `sound: null` on a slam/bubble = silent (Old Maid's secret Queen pop-ups are silent and don't buzz so nobody can hear who has her).
Opponent seats have `data-seat={name}` so effects can find them. Snap draws its own drumroll panel + SNAP! reveal (`FXShow` + reaction-time list) from `snap` claims/`result`. Sounds: `playSfx(name)` in `lib/sfx.js`.
**Calm mode** (`lib/motion.js`): new effects must still make sense with no animation — check `useCalm()` and skip anything that only moves/flashes (Fly, Confetti, burst, shake and BurnFX's fire already do).

## Layout notes
- `.hand` is `position: sticky; bottom: 0` (not fixed) and `.game-board` uses `overflow: clip`, so the table can never slide under your hand.
- `ActionMessage` always keeps its slot, so messages don't make the table jump.
- `@media (max-height: 720px)` squeezes things for iPhone SE/mini (smaller hand cards, piles, tableau…). It only hides card-back fans in seats (`.seat-extra .opponent-cards`) — never game info like Shithead face-up cards or poker seats.
- Sort pills (`.sort-group .sort-btn`) never wrap or change width when lit; `.hand-hint` wraps balanced. Keep it that way — a wrapping Sort row made the hand ~80px taller and buried the table.
- Shithead: each face-up card sits on its face-down card (`.shed-pair`), so your table cards take one row.
- Registry `maxPlayers` (Big Two: 4) / `minPlayers` (Imposter: 3, Dial It In: 2, Scribble Whispers: 3–10) disable Start in the lobby when the room has too many / too few.
- Talking games: content sits in `.talk-main` (max 480px); the Dial is an SVG with `touch-action: none` so dragging never scrolls the page.

## Liveblocks Shared State (storage)
Room id: `windy-<CODE>`. Defined in `src/lib/roomStorage.js`:
- `deck` — `LiveList` of cards `{ id, label, red }` (**use `id` as React key, never `label`**)
- `discardPile` — `LiveList`; index 0 is the top for most games (Sevens/Shithead push to the end)
- `hands` — `LiveObject`: player name → array of cards
- `gameStarted` (bool), `gameMode` (registry id), `lastDealCount` (for Play Again)
- `currentTurn` (name), `playerOrder` (`LiveList` of names)
- `lastAction` — `LiveObject { message, id, fx }`: the "what just happened" toast + its special effect (write it with `announce()`)
- `bots` — `LiveObject`: bot name → `'easy' | 'medium' | 'hard'` (host adds/removes in the lobby; only games with `bots` in the registry use them; older rooms may lack it — guard)
- `books` (Go Fish), `declaredSuit` (Crazy Eights), `snap` `{ 'claim:Name', result }`, `whist`, `shed`, `bigTwo`, `poker` (per-game `LiveObject`s; `setupPoker` replaces `poker` with a fresh one, so older rooms without it work)
- `statAttack` — ⚡ Stat Attack: piles, pot, round, result (rules/statAttack.js)
- `imposter`, `dial`, `scribble`, `joshage`, `gobble` — 🗣️ each talking game's whole state, replaced every round/question/phrase (see rules/imposter.js, rules/dialItIn.js, rules/scribble.js, rules/joshage.js, rules/gobbledygook.js)
- `gameOptions` — the host's lobby settings for the current game (talking games; Play Again reuses them)
- `watch` — `LiveObject` of spectator requests/answers (see 👀 Spectator mode)
- `stakes` — `LiveObject { unit, id, result, …tallies }`: playing for chips (`resetStakes` replaces it at every start / Play Again)
- `paused` — `{ by, at }` or null
- Presence: `{ playerId, bank, host }` (TV: `{ tv, sound }`) — `bank` = what that phone would sit down with (kept fresh by `BankPresence` in App.jsx)

## Screens / Flow
1. **Name screen** — first launch; name saved as `windy-player-name` (editable later on landing + lobby ✏️)
2. **Landing** — Create / Join / Rejoin last game (`windy-last-room`); the Join form shows a one-tap **📌 Newest game ABCD · made by Dad · 3 min ago** from the noticeboard room (Create pins it), this house only (no house yet → up to 3, labelled by house); 💰 bank pill ("Your chips: 3,450" / bust notice); small version tag, e.g. **"Updated 18 Oct, 13:51 · v5c6b488"** at the bottom
3. **Lobby** — room code, players, 🃏/🗣️ switch + swipeable game picker + the game's own settings + Start (host only; it reopens on the last game played); joiners wait. "Room not found" shows if a joiner sees nobody after 4s. Host also gets bot buttons (games with `bots`) and **💰 Play for chips? Off/1/5/10/25 per point** (games with `stakes`; resets to Off each time the lobby opens); players' banks show beside names when chips are in play
4. **Game board** — from the registry; WinnerScreen gives the host Play Again / Choose Game
- `isCreator` is local App state (`true` from Create, or from rejoining the room this phone made).
- Screen changes are driven by `useEffect` watching `gameStarted` in storage, so everyone moves together.

## Player Identity
- The player's **name is their ID** (hand keys, turn order, presence `{ playerId: name }`) — two players with the same name would share a hand
- Survives disconnects: rejoining with the same name gets your cards back
- 💰 The chip bank belongs to the **phone**, not the name (Jon chose this): renaming keeps it, another device starts fresh at 1,000, clearing Safari website data wipes it. "↺ Reset to 1,000" on the home screen (two taps)

## 📶 Bad-signal features
- `ConnectionBanner` (inside RoomProvider): red **"No signal — moves will send when you're back"** while reconnecting; orange **"Sending…"** if a move takes >~1s to sync. Moves made offline are kept on the phone and sent on reconnect.
- `Opponent` shows 🟢 when that player's phone is connected; faded + **"📵 away"** when not. A closed app shows as away instantly; sudden signal loss takes Liveblocks' server 30s+ to notice.
- `useKeepAwake` (lobby + GameHost) holds a screen wake lock so phones don't auto-lock and drop the connection.

## 🧪 Testing & debugging
- **Which version is a phone on?** The landing screen's version tag (Vite `define` in `vite.config.js`, using `VERCEL_GIT_COMMIT_SHA` on Vercel or `git rev-parse` locally). To update a home-screen app: swipe it away in the app switcher, then reopen (there's no service worker; HTML is `must-revalidate`).
- **After pushing to main:** check the live landing page shows the new short commit hash (deploys take ~15–30s), tell Jon that build reference, then ask Joshua to test on the phones.
- **Two-player testing on a laptop:** two browser contexts (e.g. Playwright `browser.newContext()`) at 390×844, one creates a room, the other joins. Use `vite preview` (production build) rather than `npm run dev` when cutting connections — the dev server's live-reload socket reloads the page.
- **Peek at a room's saved state** (secret key is in `.env.local`):
  ```bash
  curl -s -H "Authorization: Bearer $LIVEBLOCKS_SECRET_KEY" \
    "https://api.liveblocks.io/v2/rooms/windy-ABCD/storage?format=json"
  ```
- **Testing game logic without phones (or use real Liveblocks: the public key works from cloud sessions):** bundle a test script with rolldown (`node_modules/rolldown`), aliasing `src/liveblocks.config` to a tiny mock with `LiveObject`/`LiveList` classes (`get/set/delete/keys/toJSON`, `get/push/delete/insert/length`). Then call the real `setupX` / mutations on a fake `storage = { get, set }`. Imposter, Dial It In, Scribble Whispers, Joshage and Gobbledygook were checked this way too (400–600 random full games each: no stuck games, points add up, double taps / bad moves refused, fair Imposter + clue-giver rotation, no repeated words/cards). Poker: 300 random full games (chips conserved, no stuck turns, no refused legal moves), bot-vs-bot win rates, `equity()` vs known odds, and every `stakesRules` payout (sum to zero).
- **Playing the WHOLE app in one browser, no Liveblocks** (how the talking games were tested): a Vite config **inside the project folder** (Vite can't be found from outside it — delete it before committing) with a plugin whose `resolveId` sends `/liveblocks\.config(\.js)?$/` to an in-memory mock: `RoomProvider` creates `window.__root = new LiveObject(initialStorage)`; `useStorage(sel)` = `useSyncExternalStore` over a cached `__root.toJSON()`; `useMutation(fn)` runs `fn({ storage: window.__root }, …args)` then bumps a version; `useOthers` reads `window.__others` (set fake players with `addInitScript`). Then Playwright clicks through name → lobby → game for real, and plays the OTHER players by `page.evaluate(async () => { const R = await import('/src/games/rules/imposter.js'); R.castVote(window.__root, 'Mum', 'Sam', round); window.__bump() })` — same module instance as the app. For clocks (Scribble Whispers), `page.clock.install()` before `goto`, then `page.clock.fastForward(ms)` skips the wait.
- **Screenshotting a board without a room:** run Vite with a config whose `resolve.alias` maps `/liveblocks\.config(\.js)?$/` to a mock where `useStorage(sel) => sel(window.__root)`, `useMutation`/`useUpdateMyPresence` are no-ops, `useOthers` returns `[]`, `useStatus` is `'connected'`. Build `window.__root` with the real engine (as above), render the board from a temporary `harness.html`, and screenshot with Playwright at 390×844 and 390×667 (SE). Delete the harness files before committing. Opponents show as "📵 away" in this mode — that's the mock, not a bug.
- **Big hands:** `.hand-inner { margin: 0 auto }` centres the hand. Don't put `justify-content: center` on the scrolling `.hand-scroll` — it pushes cards off the left edge where they can't be reached.

## 🧯 Known issues / open decisions
- **Away player stalls poker** — no auto-pass because there's always a legal move. Offered fix: turn timer (auto-check/fold after ~45s). Not built yet.
- **Poker bots:** Easy is clearly weakest (Medium beats it ~64%); Hard ≈ Medium (Hard just bets bigger + bluffs). Tuning knobs: `STYLE` in `ai/pokerBot.js`.
- **Chips edge cases:** leaving a room before the game ends means that result never reaches your bank (rejoin while the winner screen is up to collect); banks clamp at 0, so a broke loser costs nothing while the winner is paid in full; bust = fresh 1,000 (free money). Phones on an old version don't pay out — everyone must refresh after a deploy.
- **Hole cards / hands are only hidden on screen** — all cards are in shared storage (true for every game). Fine for family play, not for real money.
- **Talking games not yet playtested at a real table** — Imposter points/hints and Dial It In band widths (`BANDS`) and Scribble Whispers clock lengths (`TIMERS`) and Joshage's clocks/points are best guesses. Joshage's voice depends on what voices the phone has (iPhones: "Daniel"). Imposter has 1 Imposter only (2 for big groups is on the todo list).
- Talking games' Next round / reveal buttons are on the host's phone (or the next online one) — a non-host who wants to move on has to ask.
- Poker runout timings: `RUNOUT_MS` / `DRUMROLL_MS` at the top of `PokerBoard.jsx`; normal (non-all-in) showdowns resolve instantly by design.

## Liveblocks Badge & Keys
- **Free plan limits (checked Dec 2026):** 10 connections per room *including the TV* (same on Pro) → `components/RoomTrouble.jsx` says so (error 4005); 3,000 collaboration minutes a month = every connected phone/TV × minutes, then it STOPS until the 1st. Usage: liveblocks.io/dashboard/usage
- The free-plan `#liveblocks-badge` is hidden in `App.css`
- Liveblocks v3 `LiveObject` has **no `toObject()`** — use `.keys()`, `.get()`, `.toJSON()`.
- The public key is `PUBLIC_KEY` in `src/liveblocks.config.js` (the old account's key is in a comment there). `.env.local`: `LIVEBLOCKS_SECRET_KEY` (only for the REST API above — never use it in frontend code)

## Deployment
- **Vercel** project `the-tech-deck` → https://the-tech-deck.vercel.app
- **GitHub:** https://github.com/bestjon-byte/the-tech-deck — **push to `main` = deploy to the live site**
- Vercel still has an old `VITE_LIVEBLOCKS_PUBLIC_KEY` setting: nothing reads it any more
```bash
git add <changed files>
git commit -m "description of change"
git push            # Vercel auto-deploys main
```
- **In Claude cloud sessions** pushing to `main` is blocked until Jon approves that exact push command (each time). So: push the `claude/...` branch, try the fast-forward push to `main` as the LAST step, and Jon gets asked. After it goes through, poll the live site for the new hash in the JS bundle (`curl` the page → `assets/index-*.js` → grep the short hash).

## Commands
- `npm run dev` — dev server; it prints a **Network** URL (e.g. `http://192.168.x.x:5173`) to open on a phone on the same Wi-Fi (the address changes, so read it from the output)
- `npm run lint` — ESLint (must be clean)
- `npm run build` — production build; `npx vite preview` serves it locally
