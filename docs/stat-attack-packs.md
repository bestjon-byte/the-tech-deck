# ⚡ How to add a new Stat Attack pack (our Top Trumps)

Instructions for Claude (or anyone) adding a new theme — Dinosaurs, Footballers,
Trains, whatever. A pack is **data only**: one JS file, one line of wiring, then
real photos. You should NOT need to touch the rules, the bot or the board.

Existing packs to copy from (`src/games/statattack/packs/`):

| Pack | File | Worth copying for |
|---|---|---|
| 🏎️ Cars | `cars.js` | a lower-wins stat (0–60, weight), a `never` value, year shown on the picture |
| ✈️ Planes | `planes.js` | the year as a stat (`yearIsStat`, oldest wins) |
| 🐟 Fish | `fish.js` | no year at all (year column is `-`), real photos |
| 🍫 Chocolate & Sweets | `sweets.js` | per-100g stats, `statNote`, `%` units, real photos (lots of overrides — brand articles show logos) |

## 1. Pick the cards and stats

- **32 cards** (must be EVEN; 32 splits fairly between 2 and 4 players). The
  code (A1…D8) is made automatically from the order.
- **4–6 stats**, all real numbers you can source. Good stats:
  - have a big spread (tiny → huge), so rounds aren't all draws;
  - don't all go up together (if the biggest card wins every stat, the game is
    boring — Sweets uses *per 100g* so a Freddo can beat a Toblerone);
  - give the weak cards a trump (oldest, lightest, deepest, slowest…).
- Every card needs a **true** fun fact, written for kids, one sentence or two.
  Check facts; the family reads these out. Hedge when unsure ("is said to").
- Use honest numbers. When the real figure is a famous estimate (fish speeds),
  say so in the file's header comment.
- Real things only (no made-up cards). Brand names on sweets etc. are fine —
  it's the game's look we keep original, never copy the real Top Trumps
  branding or name (it's a trademark; our game is "Stat Attack").

## 2. Write `src/games/statattack/packs/<id>.js`

```js
export const DINOS = {
  id: 'dinos',               // used in storage, CSS (.pack-dinos) and photo paths
  name: 'Dinosaurs',
  emoji: '🦖',
  stats: [
    { id: 'length', label: 'Length', unit: 'm', better: 'high' },
    { id: 'weight', label: 'Weight', unit: 'tonnes', better: 'high' },
    { id: 'year', label: 'Lived', unit: 'mya', better: 'low', plain: true, lowNote: 'oldest wins' },
  ],
  // yearIsStat: true,       // only if the Year column is also a stat called 'year'
  // statNote: 'Weights are best guesses',   // small print under the stats
  lines: `
Tyrannosaurus rex|🇺🇸|-|🦖|12.3|8.4|...|Fun fact here.
`,
}
```

Line format: `Name | Flag | Year | Emoji | stat1 | stat2 | … | Fun fact`

- **Flag**: a country flag, or any emoji that means "where from" (Fish uses 🌊 🪸 🏞️ 🌑).
- **Year**: a year, or `-` to hide it. If `yearIsStat: true`, it's ALSO the
  `year` stat — don't repeat it in the stat columns.
- **Emoji**: shown if there's no photo (or the photo fails to load).
- Stat columns are in the same order as `stats`, minus `year` when `yearIsStat`.
  `never` = null, always loses (the Peel P50's 0–60).
- Stat options: `unit` (`'£'` goes in front; anything else after), `better:
  'high' | 'low'`, `plain: true` (no thousands commas — for years), `never:
  'Never!'` (text for null), `lowNote` (what the card says for a lower-wins stat).
- No `|` or backtick inside a fact.

## 3. Wire it in (one line)

In `src/games/statattack/packs/index.js`: import it and add it to `PACK_LIST`. That's it —
the lobby's pack picker, the rules, the bots and the board all read from there.

Optional: a colour theme in `src/games/statattack/style.css` next to `.sa-board.pack-fish`:
`--sa-frame`, `--sa-frame-dark`, the board `background`, and a `.pack-<id> .sa-pic`
background for the emoji fallback.

## 4. Real photos (Wikimedia Commons)

```bash
python3 scripts/pack-photos.py <id>          # fetch photos for every card without one
python3 scripts/pack-photos.py <id> --redo "Card name,Other card"
python3 scripts/pack-photos.py <id> --sheet  # just rebuild the contact sheet
python3 scripts/pack-photos.py <id> --add "Card name=/path/photo.jpg" "Other card=/path/b.jpg"
```

- **Photos the family sends** (e.g. pasted into the chat) go in with `--add`.
  Match each one to its card by LOOKING at it properly — zoom in before you
  say it's wrong. (Claude once called a top-down Tiger Moth photo "a
  high-wing Auster"; Samuel spotted the lower wing peeking out, the cabane
  strut and the open cockpit. Samuel was right.) They're stored
  with `manual: true`, never replaced by a later run (unless `--redo`), and show
  no credit line. They're usually off the web, not free-licensed: fine for our
  family game, but say so if anyone wants the app public. Don't crop out
  photographers' watermarks.

- Needs Pillow and network access to `*.wikipedia.org` / `*.wikimedia.org`.
- For each card it takes the main picture of the Wikipedia article with the
  card's name. If the article name is different, or the picture is wrong, add
  an override to `scripts/pack-photos/<id>.json`:
  `{ "Card name": "Wikipedia article title" }` or
  `{ "Card name": "File:Exact Commons file name.jpg" }`. Find a better file by
  searching https://commons.wikimedia.org (or the Commons API:
  `action=query&list=search&srnamespace=6&srsearch=…`).
- It only uses pictures that are ON Commons (free licences). Logos and packet
  art on Wikipedia itself are "fair use" and are skipped on purpose. Some brand
  articles' picture IS on Commons but is still just a logo (Twix, KitKat,
  Ferrero…) — the contact sheet catches those.
- Commons *search* is often "too busy". Browsing a category works better:
  `action=query&list=categorymembers&cmtitle=Category:Twix&cmtype=file`, then
  thumbnails at `…/thumb/<a>/<ab>/<Name>/250px-<Name>` (use the standard sizes
  250 / 500 — odd sizes get rate-limited harder).
- It writes `public/packs/<id>/<slug>.jpg` (480px, ~30 KB) and
  `src/games/statattack/packs/photos-<id>.json` (file, author, licence, source page). The
  card shows a small 📷 credit that links to the source — that's what the
  CC BY / CC BY-SA licences ask for, so never remove it.
- **Look at the contact sheet** (`SHEET_DIR=… ` sets where it goes, default
  `/tmp`). Wikipedia's main picture is sometimes a map, a drawing, a dead
  specimen, a logo, a museum, or the wrong thing. Override and `--redo` those.
- Wikimedia rate-limits hard (HTTP 429). The script waits and retries; a
  32-card pack can take 15–30 minutes. Run it in the background. It saves the
  JSON at the end, so let it finish; re-running skips cards already done.

## 5. Check before committing

- `npm run lint` and `npm run build` pass.
- Every line has the right number of columns (a quick node/python check: count
  `|` per line = 4 + number of own stats).
- Look at the card in the game (`npm run dev`, start Stat Attack with bots,
  pick the pack) on a phone-sized screen — long names, big numbers, the photo.
- Update `docs/games/cards.md` (Stat Attack) and `docs/todo.md`.
