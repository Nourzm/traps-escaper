# Leave a Trap

A daily dungeon room on Reddit. Get through it alive, then hide a trap for the next person.

Every day at 00:00 UTC a new room opens: a 5 × 7 grid with you at the bottom and the door at the top.
Some tiles hide traps. A few were set by the house; the rest were set by **other redditors who
escaped before you**. Get out alive, and you hide your own trap for everyone who comes after.

## Pyr or Hydor

The first time you play, pick your element and your look:

| | Girl | Boy |
| --- | --- | --- |
| **Pyr** (Greek for fire) | Pyra | Pyros |
| **Hydor** (Greek for water) | Hydora | Hydoros |

Every trap is a pool:

| Pool | Poured by | Catches |
| --- | --- | --- |
| Poison (green) | the house | everyone |
| Tar (black) | players, free | everyone |
| Lava | players who carried 3+ gold out | Hydor only (Pyr wade through) |
| Water | players who carried 3+ gold out | Pyr only (Hydor wade through) |

The orange glow warns you about *every* pool, even ones that can't hurt you, so you never know
for sure. Rooms deal lava and water in balance (never more than one apart), so neither element
gets the harder room.

## How to play

1. Tap **Enter the room** on the post.
2. Tap a tile next to you to step onto it.
3. An **orange glow** on a tile you've stepped on means a pool sits right beside it. No glow
   means every tile next to it is safe.
4. Step into a pool that can hurt you and you lose a heart and go back to the start. The trap stays
   marked. You have **three hearts**.
5. Reach the door to escape. Then **pick a pool and tap any dashed tile to pour it**. It goes into
   the room for players who come after you, with your name on it.
6. The results card shows how many escaped and died today, your streak, how many people your traps
   have caught, and the deadliest trappers of the day.

**Gold.** Coins lie on the floor, mostly right beside traps. They only count if you get out,
so every coin is a choice: play it safe, or get greedy. The richest escapers of the day are listed.

## A different room every day of the week

| Day (UTC) | Room | Twist |
| --- | --- | --- |
| Monday | Dark room | Pitch black: you only feel the draft on the tile you stand on |
| Tuesday | Gold rush | Twice the gold, and every coin sits beside a trap |
| Wednesday | The maze | Walls block the way: fewer paths, deadlier traps |
| Thursday | Two doors | Two exits, and one of them is a trap |
| Friday | Crumbling floor | Tiles break behind you, so there's no going back. Corner yourself and you fall |
| Saturday | The great hall | A 7 × 9 room, five hearts, more player traps |
| Sunday | Hall of trappers | Built from the week's deadliest player traps |

No account needed to try it: **Practice room** lets you play any day's room anytime, unscored.

## Why it's a Reddit game

- **Players are the level designers.** Each room is 5 house traps plus up to 4 traps from real
  players: today's, topped up with yesterday's. The least-used traps are dealt first, so every
  trap gets its turn.
- **Death map.** Inside the room the glow is your only hint. Once you're out, the board shows a
  skull and a count on every tile where someone died today, with the face of who fell there.
- **Credit for catches.** When you die on a player's trap, the game names them ("SNAP! u/name's
  trap"). Their catch count goes up, and the deadliest trappers are listed each day.
- **Flair.** Your user flair shows your streak and catches, e.g. `3 day streak · 7 caught`.
- **Comments.** After your run you can post your result as a comment. The game shows you the exact
  text first, and it's once per room.
- **Daily.** One shared room per day, same house traps for everyone, a streak for coming back.

## Fairness rules

- A trap can never go on the entrance, the tile beside it, the door, or a tile that already has a trap.
- A player trap that would block every path to the door is skipped, so every room can be
  solved.
- You never meet your own trap.
- The server keeps trap positions hidden until your run is over. The client only learns whether a tile it
  has stepped on has a trap beside it.

## Tech

Built on [Devvit Web](https://developers.reddit.com/) with React 19, Tailwind 4, Vite and a
Hono server.

| Path | What's there |
| --- | --- |
| `src/shared/game.ts` | Pure rules: room generation, moves, glow, placing traps |
| `src/server/core/daily.ts` | The daily room: dealing traps, the death map, stats, streaks, catches |
| `src/server/routes/api.ts` | `/api/state`, `/api/move`, `/api/place`, `/api/share`; flair and comments |
| `src/server/routes/scheduler.ts` | Daily job that posts the new room |
| `src/client/` | Feed card (`splash.tsx`) and game (`game.tsx`, `Board.tsx`) |
| `src/client/art/` | The painted art as small WebP files |

## Art

The characters, pools, rooms, logo and board pieces were painted with ChatGPT's image
generation from our own descriptions (`art/PROMPTS.md`); none of it copies an existing game.
`python tools/art.py` cuts the transparent sheets apart and shrinks everything to WebP
(about 800 KB for the whole set).

Data lives in Redis per installation: runs, traps, deaths (sorted sets) and stats (hashes).
Each day's data is kept for 14 days.

## Develop

```sh
npm install
npm run login        # once
npm run dev          # playtest on your test subreddit
npm run test:unit    # rule tests
npm run test:types   # type-check
npm run lint
```

A local preview with made-up players, no Reddit needed: `npm run build`, then
`node --import ./tools/ts-resolve.mjs tools/preview-server.ts` and open
http://localhost:5199/game.html.

## Credits

Music and sounds are CC0 (public domain); thank you to their authors:

- "The Old Tower Inn" by RandomMind, the menu music
  ([OpenGameArt](https://opengameart.org/content/medieval-the-old-tower-inn))
- "Loopable Dungeon Ambience" by JaggedStone, the sound inside a room
  ([OpenGameArt](https://opengameart.org/content/loopable-dungeon-ambience))
- Kenney ([kenney.nl](https://www.kenney.nl)): "50 RPG sound effects" for steps, coins, the book,
  page turns and the creak, and "85 Short music jingles" (pizzicato) for winning, losing a heart and
  losing

The glow, wading and pouring sounds are made in code (`src/client/sound.ts`).

## License

BSD-3-Clause
