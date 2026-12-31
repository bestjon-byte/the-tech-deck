# The Tech Deck

Cards that can't blow away in the wind. Everyone sits round the same table with their own phone, joins a room with a 4-letter code, and plays.

**Play it: https://the-tech-deck.vercel.app** · On a telly: https://the-tech-deck.vercel.app/tv

Started by Joshua (11) and his dad as a vibe-coding project ([how it started](docs/how-it-started.md)), and now what our family plays.

## The games

- **Card games (12):** Free Play, Go Fish, Crazy Eights, Black Jack, Snap, Old Maid, Sevens, Knockout Whist, Shithead, Big Two, Texas Hold'em, Stat Attack
- **Talking games (6):** Imposter, Dial It In, Scribble Whispers, Joshage, Gobbledygook, Dodgy Note

There are computer players for Black Jack, Big Two, Texas Hold'em and Stat Attack, chips to play for that you keep between games, and a TV screen that shows the table without giving anything away.

## Playing

1. The first time, one person taps **Make a new house** and everyone else picks it from the list (the TV too). Phones remember it.
2. One person taps **Create Game** and picks a game.
3. Everyone else taps **Join Game**. The newest game in your house is offered, so you don't need to type the code.
4. Had enough of a game? Whoever made the room taps **Leave**, then **Pick another game**, and everyone goes back to the room together.
5. On an iPhone, use Share → **Add to Home Screen** to make it an app. To update it, swipe it away and open it again. The version is at the bottom of the home screen.

A room holds 10, and the TV counts as one.

## Running it

You need Node 22, and a `.env.local` file with `VITE_LIVEBLOCKS_PUBLIC_KEY=pk_…` (from liveblocks.io).

```bash
npm install
```

```bash
npm run dev
```

It prints a **Network** address to open on a phone on the same Wi-Fi.

| Command | What it does |
|---|---|
| `npm run lint` | Checks the code for mistakes |
| `npm test` | Plays every game thousands of times and checks the rules (about 5 seconds) |
| `npm run test:phones` | The real app on several pretend phones and a TV (about a minute). Needs [bun](https://bun.sh), and `npx playwright install chromium` the first time |
| `npm run build` | Builds the live version |

GitHub runs all four on every push. Pushing to `main` puts it live in about 30 seconds.

## Where things are

| | |
|---|---|
| [CLAUDE.md](CLAUDE.md) | What Claude needs to know to work on this |
| [docs/architecture.md](docs/architecture.md) | How it all works: rooms, turns, bad signal, chips, the TV |
| [docs/adding-a-game.md](docs/adding-a-game.md) | Adding a game, step by step |
| [docs/games/](docs/games) | House rules for each game, and why they're like that |
| [docs/stat-attack-packs.md](docs/stat-attack-packs.md) | Adding a Stat Attack pack |
| [docs/todo.md](docs/todo.md) | What's next |
