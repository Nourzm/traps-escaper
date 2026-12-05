# Devpost draft: Leave a Trap

Paste each section into the matching Devpost field. Fill the **[brackets]** before submitting.

---

**Project name:** Leave a Trap

**Elevator pitch (one line):**
A daily temple room on Reddit where the traps were poured by the redditors who escaped before you.

**App link:** https://developers.reddit.com/apps/traps-escaper

**Test subreddit:** https://www.reddit.com/r/traps_escaper_dev  ·  **Demo post:** [post link]

**Repo:** [https://github.com/Nourzm/leave-a-trap, once it's public]

**Video:** [YouTube link]

---

## Inspiration

Most daily games are played next to other people: everyone solves the same puzzle, then compares.
We wanted a daily game where you play *against* other people's choices. You get out of the room,
then you pour part of tomorrow's danger for everyone else.

## What it does

Every day at 00:00 UTC a new room is posted to the subreddit: a grid of temple floor slabs with the
entrance at the bottom and a door at the top.

- **Pick your element once.** The first time you play you choose Pyr (Greek for fire) or Hydor
  (water), and one of four characters: Pyra, Pyros, Hydora or Hydoros. Three short cards explain
  the rules, and a ? brings them back anytime.
- **Walk the room.** Tap a tile next to you and your character hops onto it. An **orange glow**
  means a pool is right beside that tile, but not which one.
- **Pools.** The house pours green poison and players pour black tar; both catch everyone. Lava
  can't hurt Pyr and water can't hurt Hydor: you wade right through your own element. Step into
  the wrong pool and you lose one of three hearts and go back to the start.
- **Gold** lies beside the pools and only counts if you get out, so every run asks how greedy you
  dare to be.
- **Escape, then leave a trap.** Reaching the door opens "You escaped!", and you pick a pool to
  hide for the next players. Carry out 3 gold and you can pour lava (catches only Hydor) or water
  (catches only Pyr) instead of tar. Rooms deal lava and water in balance, so neither element gets
  the harder room.
- **The result** appears as a card on top of the map, with your character cheering or sulking,
  the day's numbers and the deadliest tile. "See the map" shows the death map: a skull, a count
  and a snoovatar on every tile where someone died today. It stays hidden until you're out, so it
  never spoils the room.

**Every weekday has its own room**, with its own painted scene: Monday a pitch-dark crypt, Tuesday
a gold-rush treasury, Wednesday a forest maze, Thursday a temple with two doors (one is a trap),
Friday a volcano whose floor crumbles behind you, Saturday a great marble hall, and Sunday's Hall
of Trappers, built from the week's deadliest player traps.

Each room is a few house traps plus traps from real players. The least-used traps are dealt first,
and the game never seals the path or deals you your own trap, so the room is built by the
community and always solvable.

What makes it a Reddit game:
- **Your trap hurts real people.** Dying names who poured the pool ("Swept under! name's
  water"), and their catch count goes up. When you come back, the game tells you who your traps
  caught while you were away.
- **A spoiler-free brag.** One tap posts your path in the comments, one line of squares per life, the
  way daily puzzles are shared: each step shows what happened (stone, glow, gold, skull, door), never
  where.
- **User flair** shows a title that grows with your streak, plus your catches:
  `Trapper · 8 day streak · 12 caught`.
- **The feed card** shows the day's twist and how many explorers have played and got out.
- A **practice room** for any weekday, for another go or for visitors who aren't logged in.

It's fun even for the first player of the day (house traps, practice), and it gets meaner and
funnier the more people play.

## How we built it

Devvit Web: React 19 on the client, Hono on the server, Redis for state and the Devvit scheduler
for the daily post.
- The rules live in one pure TypeScript module shared by the server (the daily room) and the
  client (practice), with 21 unit tests.
- The server never sends hidden pool positions while you play, and the death map only once you're
  out, so the answers can't be read from the network.
- Redis: hashes for traps and stats, sorted sets for deaths and the deadliest trappers. Each day's
  data is kept for 14 days.
- Every screen fits a phone without scrolling, checked from 320 px wide up to Reddit's desktop
  view.
- Art: the characters, pools, rooms, logo and board pieces were painted with ChatGPT's image
  generation from our own descriptions; a small script cuts the sheets apart, cleans backgrounds
  and shrinks everything to WebP (about 1 MB in all).
- Sound: CC0 music ("The Old Tower Inn" by RandomMind) on the menus, a CC0 dungeon ambience by
  JaggedStone inside rooms, and CC0 effects and jingles by Kenney. Sound and music each have a
  switch.

## Challenges

- **Fairness with player-made levels.** Players can pour anywhere, so every player trap is checked
  with a path search when the room is built, and one that would seal the room is skipped.
- **Not spoiling it.** Shared results show what happened, never where; the death map waits until
  you're out; the feed card shows live numbers without dealing you a room.
- **Fun from day one.** Judges and early players open the post when almost nobody has played.
  House traps and the practice room make it a real game when you're alone.
- **Sound on a phone.** Phones only allow audio after a tap, so the music starts on your first tap
  in the game.

## Accomplishments

A full daily loop: pick an element, walk the room, escape, pour a trap, see the death map, brag in
the comments, get flair, and come back to find out who your trap caught.

## What we learned

[Your own words: for example Devvit Web, designing for a daily rhythm, working with generated art, …]

## What's next

- A pinned daily comment from the game with the day's deadliest trap
- An archive: each day's post stays playable for a week (just for fun, outside the streak), and the newest post pins itself
- A weekly recap post for the Hall of Trappers
- Moderator settings for room size and trap count

## Built with

devvit, react, typescript, vite, hono, redis, web-audio

## Credits

Music and sounds are CC0: "The Old Tower Inn" by RandomMind, "Loopable Dungeon Ambience" by
JaggedStone, and Kenney's "50 RPG sound effects" and "85 Short music jingles" (all on
OpenGameArt). Fonts: Cinzel Decorative and Lora (Google Fonts, OFL).
