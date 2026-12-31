# Card games

House rules, and why they're like that. Each game's code is in `src/games/<id>/`, and the top of its `rules.js` lists what it keeps in storage.

## 🃏 Free Play
**Cards each:** host picks 1–13 each

No rules: draw, play, Undo, Shuffle. The only game you can start on your own. There are no turns, so two people can draw the same card at the same instant: one phone spots the twins and swaps one of them (`fixTwins`).

## 🎣 Go Fish
**Cards each:** 7 (2p) / 5 (3+p)

Ask someone for a number you hold. If they've got any you get them all and go again; if not you fish, and go again only if you fish what you asked for. Four of a number is a book, kept in storage `books`. Over at 13 books, and a tie has more than one winner.

## 🎵 Crazy Eights
**Cards each:** 7 / 5

Match the number or the suit. 8s go on anything and choose the suit (`declaredSuit`). Drawing ends your go. When the deck runs out, the pile's shuffled back in.

## 👏 Snap
**Cards each:** whole deck

Each phone times its own player's reaction (card landing on THAT screen → finger down) and writes its own `snap['claim:Name'] = { match, ms }` (match = top card id). First claim starts a 🥁 drumroll; after `SNAP_WINDOW_MS` (2s) the in-charge phone awards the pile to the lowest `ms` and writes `snap.result` (winner + everyone's times) for the reveal. (It used to be one shared `snap.winner` key — last write won, so the SLOWEST snap to reach the server took the pile.) Mis-snap costs 5 cards; if nobody can flip and there's no match, the last flipper keeps the pile (wins). A mis-snap that takes your last cards on your own turn passes the turn on (it used to freeze the game).

## 🙅 Old Maid
**Cards each:** whole deck minus Q♣

The Q♣ is taken out, so one Queen can't be paired. Pairs go by themselves. Take a hidden card from the next person with cards. **Hands stay in the order they were dealt and a taken card goes in at a random place**: they used to be sorted, so the Queen was always near the right and taking the left-hand card nearly always won. Starts with someone who has cards. Queen pop-ups are silent, so nobody hears who's got her.

## 🔢 Sevens
**Cards each:** whole deck

Start each suit with its 7, then build up and down. You can only pass if you're stuck, and it happens by itself. The table is `discardPile`. For chips it's Fan Tan rules: a pass costs a point.

## 🎩 Knockout Whist
**Cards each:** 7,6,5…1 per round

State in `whist`. Win no tricks and you're out, but everyone gets one dog's life: a single card in the next round. Most tricks chooses trumps, and **sees their new hand first**. Clearing a trick names which trick it is (`trickId`), so a slow phone can't clear the next one; trick winner's phone (or in-charge fallback) clears the trick after 1.6s; the card winning a trick in progress glows green (WINNING tag, via `whistTrickWinner`)

## 💩 Shithead
**Cards each:** 3 down + 3 up + 3 hand (6+ players: 2 packs, `packsFor`)

State in `shed` (per-player keys `fu:Name`, `ready:Name`, `outWith:Name` = the card(s) they went out with). 2 resets; 3 is glass (you play on what's under it); after a 7 it's 7 or lower, so a 7 goes on a 7 (Pagat's rule); a 10 or four of a kind burns the pile and you go again → `shed.lastBurn` makes every phone play `BurnFX` 🔥

## 2️⃣ Big Two
**Cards each:** 13 (4p) / 17 (2–3p)

State in `bigTwo`; 3♦ opens (set aside for 3 players); `legalPlays()` lists every legal move → smart highlights; `leftAtWin` records everyone's cards when the first player goes out (for chips)

## 🖤 Black Jack
**Cards each:** 7 (≤6p) / 5 (7–8p)

Uno with a normal deck. State in `blackJack` `{ dir, pickup, suit }`; pile = `discardPile` (top at index 0). 2 = pick up 2, Black Jack = pick up 7 (2s and Black Jacks stack onto each other), Red Jack cancels a pick-up, 3 invisible (`effectiveTop` sees through it), 7 reverses (2 players: go again), 8 skips, Ace wild + choose suit. Several cards of the same number in one go. Moves (`doPlay`/`doTake`) live in `src/games/blackjack/rules.js` so bots + tests share them. Bots: `src/games/blackjack/bot.js` (Hard beats Medium ~58%, Easy ~76%)

## 🤠 Texas Hold'em
**Cards each:** 2 hole cards per hand

State in `poker` (chips, bets, committed, board, dealer/sb/bb, result — see top of `src/games/poker/rules.js`). Betting + side pots + hand evaluator (`bestHand`) all in `src/games/poker/rules.js`; `doAction` for every bet; one phone (`useInCharge` on the dealer) deals the next hand, guarded by `handNo`. All-in with nobody left to bet → phase `runout`: cards face up, live win % (`equity()`, seeded so every phone agrees), and the same phone deals each street on a timer via `runoutStep(handNo, boardLen)` (RUNOUT_MS in the board; drumroll before the river; RIVER MIRACLE! if a 70%+ favourite loses). Players sit down with their whole 💰 bank (`lib/bank.js`, saved per PHONE): each phone shares it in presence (`bank`, via `BankPresence` in App.jsx), the lobby/Play Again pass `banks` to `setup`, and each phone moves its own bank by what it won or lost at that table. Broke or new → fresh 1000 (bots always 1000). Blinds 10/20 doubling every 8 hands. Bots: `src/games/poker/bot.js`. Easy is clearly weakest (Medium beats it about 64%); Hard is about the same as Medium, it just bets bigger and bluffs. **Leave mid-hand = fold** (`leaveTable`): your bet stays in the pot, your bank keeps only what's in front of you, and you're not dealt in again until you sit back down (`sitDown`). Went bust? No coming back, or the game would never end. Your 2 cards + chips + buttons are a sticky bottom dock (`.poker-dock`), not a `Hand`

## ⚡ Stat Attack
**Cards each:** whole pack, dealt out

Our own game in the Top Trumps genre (own name — the real name's a brand). NOT playing cards: packs of real cars / planes / fish / chocolate & sweets in `src/games/statattack/packs/` (`cars.js`, `planes.js`, `fish.js`, `sweets.js` — one line per card `Name|Flag|Year|Pic|stats…|Fact`, parsed by `src/games/statattack/packs/index.js`; 32 each, keep it even; year `-` = none shown). Fish + Sweets have REAL photos from Wikimedia Commons: `public/packs/<pack>/*.jpg` + `src/games/statattack/packs/photos-<pack>.json` (file, author, licence, source — the card shows a 📷 credit link, required by CC BY/BY-SA, keep it), fetched by `scripts/pack-photos.py <pack>` (overrides in `scripts/pack-photos/<pack>.json`); no photo / broken photo → the emoji. **Adding a pack: `docs/stat-attack-packs.md`** (data + one line in `PACK_LIST`, nothing else). State in `statAttack` (src/games/statattack/rules.js): `pile:Name` arrays of card numbers (top first), `pot`, `chooser` (= `currentTurn`), `phase` pick → reveal → … → over, `result`. You only see your own top card; chooser taps a stat (`pickStat` works out the result straight away), every phone animates the reveal, then the winner's phone (`useInCharge`) calls `finishRound` after `REVEAL_MS` (anyone can tap Next). Draw → cards to the middle, same chooser again. Some stats are lower-wins (`better: 'low'`: 0–60, car weight, plane's first flight, sweet's first made; `lowNote` sets the "oldest wins" text; `never` = null always loses). Sweets stats are per 100g (`statNote` prints that under the stats). Lobby options: pack, length (`all` or 15/30 rounds, tie at the end = sudden death). Bots: `src/games/statattack/bot.js` (percentile of each stat in the pack). `spectate: false` in the registry (cards aren't in `hands`). An away player is picked for automatically.
