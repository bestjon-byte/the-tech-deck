# To do

Open things only. Finished ones are in the git history.

## Bugs to watch for

- [ ] **Game crashes and everyone's kicked out.** Never reproduced. The crash screen now shows what broke: screenshot it. (30 Dec 2026)
- [ ] **A game starting with everyone's cards gone.** Found and fixed on 30 Dec 2026 (two phones setting the same room up). If it ever happens again, note the game and what was tapped.
- [ ] Sound may not come back after a phone call on an iPhone. From reading the code, not seen.

## Next, best first

- [ ] **Get back in by itself:** a reloaded phone goes straight back to its game. (Careful: a game that crashes on opening mustn't loop.)
- [ ] **Latecomers join talking games** at the next round, instead of waiting for the next game
- [ ] **Scribble drawings survive a reload**, like Dodgy Note's drafts do
- [ ] **Easier to use:** cards as proper buttons for screen readers, Enter to join a room
- [ ] **Bots for more games.** Every game now has a `moveFor` for away players, which is most of an easy bot
- [ ] **What did we play?** Wins per person, across nights
- [ ] A poker turn timer, if "Play for Sam" isn't enough

## To try at the table

- [ ] Away players: lock a phone on its own go. Is 6 seconds right? Are the moves sensible?
- [ ] Real telly: is it readable from the sofa? Does its own browser work, or is casting a laptop better?
- [ ] Laugh-o-meter, now on every phone: is 100 hard enough, or impossible? Do big laughs beat reading out loud? (`OUTRAGEOUS` in `src/lib/loudness.js`, `MIN_NOISE` in `src/games/scribble/rules.js`)
- [ ] Gobbledygook: are the new phrases too hard now? Note any duds
- [ ] Imposter: are the points fair? Hints too easy or hard? Which words are rubbish?
- [ ] Dial It In: are the bands too wide? Which scales are rubbish? A team mode?
- [ ] Scribble Whispers: is 60 seconds right for drawing?
- [ ] Joshage: which questions are too easy, hard or dull?
- [ ] Dodgy Note: is 2 minutes right? Enough little words? Which magnets are duds?
- [ ] Poker: too slow? Blinds up too fast? Are the all-in pauses the right length?
- [ ] Black Jack: can you finish on a magic card? Can an 8 answer an 8? A penalty for not saying "last card"?
- [ ] Chips: is Big Two's ×3 ×2 too brutal?
- [ ] Stat Attack: is the reveal the right speed? Fish speeds are famous estimates and sweets are per 100g: anything look wrong?
- [ ] Effects: too much? Which sound is annoying?

## Ideas

- Imposter: two Imposters for 6 or more, your own word list, a discussion timer
- Scribble Whispers: fill bucket, save the funniest chain as a picture, an AI judge for the drawings (needs an API key on Vercel)
- Stat Attack: real photos for Cars and Planes (`python3 scripts/pack-photos.py cars`), more packs (trains, dinosaurs, footballers, animals, boats)
- Poker: make the Hard bot actually harder than Medium. Big Two: smarter still
- More card games: War, Spoons, Crazy Eights where you draw until you can play
- More talking games: Spyfall-style locations, phone-on-forehead charades, 20 Questions, one-word clues where duplicates cancel, "think like everyone else"
