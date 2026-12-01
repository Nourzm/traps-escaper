# Devpost draft: Leave a Trap

Paste each section into the matching Devpost field. Fill the **[brackets]** before submitting.

---

**Project name:** Leave a Trap

**Elevator pitch (one line):**
A daily dungeon room on Reddit where the traps were set by the redditors who escaped before you.

**App link:** https://developers.reddit.com/apps/traps-escaper

**Test subreddit:** https://www.reddit.com/r/[subreddit]  ·  **Demo post:** [post link]

**Repo:** [https://github.com/Nourzm/leave-a-trap, once it's public]

**Video:** [YouTube/Vimeo link]

---

## Inspiration

Most daily games are played next to other people: everyone solves the same puzzle, then compares scores.
We wanted a daily game where you play *against* other people's choices. You get through the
room, then you design part of tomorrow's danger for everyone else.

## What it does

Every day at 00:00 UTC a new room is posted: a 5 × 7 grid with the entrance at the bottom and the door at the top.

- Tap a tile next to you to step onto it. An **orange glow** means a trap is right beside you.
- Step on a trap and you lose one of three hearts and go back to the start. The trap stays marked.
- Reach the door to escape, then **hide your own trap** in the room. It goes into the rooms of
  people who play after you, with your name on it.

**Pyr or Hydor.** On your first visit you pick an element, Pyr (Greek for fire) or Hydor (water),
and a look: Pyra, Pyros, Hydora or Hydoros. The house pours green poison, and players pour black tar
that catches everyone. Carry 3 gold out and you can pour **lava** (catches only Hydor) or
**water** (catches only Pyr) instead. The glow warns you about every pool, even the ones your
element can wade through, and each room deals lava and water in balance.

Gold coins lie beside the traps and only count if you get out, so every run asks how greedy
you dare to be.

**Every weekday has its own room:** Monday is pitch dark, Tuesday is a gold rush, Wednesday a maze,
Thursday has two doors (one is a trap), Friday's floor crumbles behind you, Saturday is a bigger
hall, and Sunday's room is built from the week's deadliest player traps. The feed post announces
the day's twist, so there's a new reason to open it every day.

Each room is a few house traps plus traps from real players. The least-used traps are dealt first,
and the game never seals the path or gives you your own trap. So the room really is built
by the community, and it's always solvable.

What makes it a Reddit game:
- **A death map** after your run: a skull, a count and a snoovatar on every tile where someone died today.
- **"SNAP! u/name's trap"**: dying names the trapper, whose catch count goes up. The results card
  lists the deadliest trappers of the day.
- **User flair** shows your streak and catches: `3 day streak · 7 caught`.
- **One-tap result comment** (you see the exact text first, and it's once per room) brings the discussion into the
  comments.
- A **practice room** for anyone who wants another go or isn't logged in.

It's fun even if you're the first player of the day (house traps, practice room), and it gets
meaner and funnier the more people play.

## How we built it

Devvit Web: React 19 + Tailwind 4 on the client, Hono on the server, Redis for state, and the Devvit
scheduler for the daily post.
- The rules live in one shared, pure TypeScript module used by both the server (daily room) and
  the client (practice room), with unit tests covering a year of generated rooms.
- The server never sends hidden trap positions while you're playing. The client only learns whether a tile
  has a trap beside it, so the answers can't be read from the network.
- Redis: hashes for traps and stats, sorted sets for deaths and the deadliest trappers. Each day's
  data is kept for 14 days.
- All art is inline SVG, built for the post's viewport, with reduced-motion support.

## Challenges

- **Fairness with player-made levels.** Players can place traps anywhere, so every player trap is checked with a
  path search when the room is built, and one that would seal the room is skipped.
- **Not spoiling it.** The feed card shows live stats without dealing you a room, so
  scrolling past doesn't start your run.
- **Fun from day one.** Judges and early players open the post when almost nobody has played yet.
  House traps and the practice room make it a real game when you're alone, and other players
  make it better.

## Accomplishments

A full daily loop: play, escape, place a trap, catch someone, get flair, brag in the comments. All of it
fits on one phone screen with no tutorial.

## What we learned

[Your own words: e.g. Devvit Web, designing for a daily rhythm, …]

## What's next

- Room themes (a different look for each weekday)
- "Your trap caught 3 people today" summary when you come back
- Moderator settings for room size and trap count

## Built with

devvit, react, typescript, tailwindcss, vite, hono, redis
