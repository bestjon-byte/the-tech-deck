# 🎯 Dial It In (2+ players)

Code: `src/games/dial/`. State: storage `dial`.

Our own game in the "guess the spot on a scale" genre (own name, cards and look — not a copy of any one game).
- Each round one **clue-giver** (round the table; `laps` 1–3 clues each) picks one of 2 scale cards (`src/games/dial/cards.js`, 80 `Left|Right` opposites), holds the dial to see the secret target (6–94), says ONE clue out loud (can type it too) and taps "I've said my clue".
- Everyone else drags a needle on their own phone (SVG half-circle `Dial`, 0 = left end, 100 = right) and locks it in (`g:Name`, changeable until the reveal). Phases: `clue` → `guess` → `reveal` → … → `over`.
- **Reveal** (host phone, automatically once all are locked, or "Reveal now"): drumroll, then the bands open. Within 4 = **4**, 11 = **3**, 18 = **2** points (`BANDS`). The clue-giver scores the rounded **average** of the guessers' points, so a good clue pays. `skipGiver` if the clue-giver's phone has gone.
