# ✂️ Dodgy Note (3–10 players)

Code: `src/games/note/`. State: storage `note`.

Our own game in the "sentence out of word magnets" genre (Ransom Notes family — own name, words and look).
- Everyone gets the same prompt and their own 60 magnets (`tray:Name`), builds a note of up to `MAX_WORDS` (14). Notes are shown one at a time with NO names, a reader (round the table) says each out loud, then everyone votes (not for their own). 1 vote = 1 point. No judge, so nobody sits out.
- **Prompts are MESSAGES to convey, never questions** ("Tell someone you've blocked the toilet", "Ask the neighbours to…", "Warn…", "Confess…"): somebody to say it to + something specific to say. v1 was all questions ("What's that smell?") and Jon spotted at once that it missed the point of the game.
- **Two decks** (lobby, 😇 `innocent` is the default): **`innuendo` GOLDEN RULE — every word and prompt must be 100% innocent on its own** (moist, plunger, marrow); the rudeness only happens in people's heads. Never add explicit words, and no kids/school stuff in that deck: this is Joshua's app.
- **Trays:** the slot number decides the kind of word (`LAYOUT`: 6 who, 14 things, 10 doing, 8 describing, 16 core little words everyone ALWAYS gets, 6 extra little words). Used magnets are replaced by the same kind in the same place next round (`refill`), or not at all in "Gone for good" (`words: 'shrink'`). One swap of all juicy words per game (`swap:Name`). Endings start with `-` and snap on; `noteText` spells it out.
- **Layout:** the writing screen is exactly one screen tall; `useFit` makes the magnets as big as will fit, so all 60 are always visible (28px tall on an iPhone SE, 36px on a normal iPhone, 72px on iPad). Used magnets fade but keep their place. Tap to add/remove, drag in the strip to reorder. The draft is kept in sessionStorage so a page reload doesn't lose it.
- **Clock** 75s / 2 min / none: at 0 your phone hands in your draft; `GRACE` (5s) later the host's phone moves on.
- Checked with 2,000 simulated games (no duplicate magnets, no votes for yourself, votes = points, double taps harmless).
