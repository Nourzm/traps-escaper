# Reddit's Game of the Day: what matters (read live 2026-11-28)

Rules: https://redditgameofday2026.devpost.com/rules

**Deadline:** Tue Dec 8, 2026 6:00 pm PST = Wed Dec 9, 03:00 Algiers. Our target: Dec 7.
**Judging:** Dec 9–16. The demo post must keep working, with fresh daily content, through that week.

## Required
- App built on Devvit Web, using Interactive Posts
- Text description
- App link: developers.reddit.com/apps/{app-name}
- Detailed README.md at the app root (what it is, how to play)
- Test subreddit link + a post running the game. Public subreddit, under 200 members
  (or install the devvit-dev-bot app so admins can join)

## Optional
- Video, under 1 minute, public on YouTube/Vimeo, showing it running
- Public repo
- Developer feedback survey (separate $200 prize pool)

## Do NOT publish the app
Upload and playtest only. Organisers ask entrants not to submit for App Review.
Consequence: `runAs: 'USER'` (posting a comment as the player) only acts as the player
for the app owner until approval. For everyone else it posts from the app account.

## Judging (equal weights)
1. Delightful UX
2. Polish (close to publishable, follows Devvit Rules, self-explanatory from the demo post)
3. Reddit-y (community, comments, flair; not "a game about Reddit")
4. Daily content

Organisers say they see too much of: space shooters, clones, simple platformers,
collaborative storytelling, **trivia**. Also: "no AI slop" look, fit the viewport,
minimal onboarding, one clear result card.

## Eligibility
Algeria not excluded. Entrant must be of the **age of majority where they live**
(19 in Algeria). Confirmed 19+ (relayed from the RampUp session, 2026-11-28).

## Chosen concept (2026-11-28): Leave a Trap
One shared room per UTC day. Hidden traps; an orange glow means one is adjacent; three lives.
Escape, then hide your own trap for later players. Room = 5 house traps + up to 4 player traps.
Streak + catches shown as user flair; optional result comment; practice room.
Rough look-and-feel test: `prototypes/trap-run.html`.

**Code status (2026-11-29):** the project folder is the app, built from the official React
template (the web wizard failed, so the project was set up by hand). Type-check, lint (0 errors),
8 rule tests and build pass. Full loop checked in a local preview (`preview` in
`.claude/launch.json`, uses made-up local players). Not yet run on Reddit.
**2026-11-30:** uploaded and registered as **traps-escaper** (developers.reddit.com/apps/traps-escaper),
owner u/Formal-Host2201. In-game title stays "Leave a Trap". Next: `npm run dev` playtest on Reddit.
README.md is still the template's: rewrite before submitting.

**2026-12-01:** Nour asked for all 7 weekday twists + gold (risk/reward), built and
checked in the local preview (`?day=N` plays the room N days ahead). Not yet uploaded
to Reddit again. Ideas set aside for now: waves, bluff traps, "your trap caught N" welcome, visual polish.

## Design constraint that follows
Judges will probably open the post when almost nobody else has played, so the game
must be satisfying solo and get better with a crowd. No fake players.

## Platform notes (github.com/reddit/devvit-docs)
- Node 24.18+ (this PC: 26.13.1)
- Create: https://developers.reddit.com/new → React template → follow terminal steps
- `npm run dev` playtests on an auto-created private subreddit
- Redis per installation (100 MB while unpublished); Scheduler with cron in devvit.json
- developers.reddit.com is blocked in Claude's browser pane: Nour does the steps there

**2026-12-01 (later):** dungeon art pass, no emoji, Cinzel/Alegreya fonts (v0.0.4 installed). Then Pyr/Hydor:`n players pick Pyra, Pyros, Hydora or Hydoros. Pools: house poison, player tar, and lava/water`n (need 3 gold carried out; each catches only the other element). Rooms keep lava and water balanced.`n Inspired by the fire-and-water genre with our own names and art; no Fireboy and Watergirl names or designs (their name is a registered trademark).

