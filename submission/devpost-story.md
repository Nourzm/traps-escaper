Inspiration

Most daily games are played next to other people. Everyone solves the same puzzle, then compares. We wanted a daily game where you play against other people's choices. You get out of the room, then you pour part of tomorrow's danger for everyone else.

What it does

Every day at 00:00 UTC a new room is posted to the subreddit and pins itself. It is a grid of temple floor slabs with the entrance at the bottom and a door at the top. The game opens on its own main page, with music, the day's twist and how many explorers got out.

The first time you play, you pick your element, Pyr (Greek for fire) or Hydor (water), and one of four characters: Pyra, Pyros, Hydora or Hydoros. A few short cards explain the rules, and How to play brings them back anytime.

You walk the room by tapping a tile next to you, and your character hops onto it. An orange glow means a pool is right beside that tile, but not which one. The house pours green poison and players pour black tar, and both catch everyone. Lava can't hurt Pyr and water can't hurt Hydor, so you wade right through your own element. Step into the wrong pool and you lose a heart and go back to the start.

Gold lies beside the pools and only counts if you get out, so every run asks how greedy you dare to be.

When you reach the door, you hide a pool for the next players. Carry out 3 gold and you can pour lava, which catches only Hydor, or water, which catches only Pyr, instead of tar. Rooms deal lava and water in balance, so neither element gets the harder room.

Your result appears as a card over the map, with your character cheering or sulking, the day's numbers and the deadliest tile. The death map shows a skull, a count and a snoovatar on every tile where someone died today. It stays hidden until you're out, so it never spoils the room.

Every weekday has its own room and its own painted scene. Monday is a pitch-dark crypt, Tuesday a gold-rush treasury, Wednesday a forest maze, Thursday a temple with two doors where one is a trap, Friday a volcano whose floor crumbles behind you, Saturday a great marble hall with five hearts, and Sunday the Hall of Trappers, built from the week's deadliest player traps.

Each room is a few house traps plus traps from real players. The least-used traps are dealt first, you are never dealt your own trap, and a trap can never seal the room, because tiles that would leave no way to the door can't be chosen. The room is built by the community and is always solvable.

It is a Reddit game at heart. Your trap hurts real people: dying names who poured the pool, their catch count goes up, and when you come back the game tells you who your traps caught while you were away. One tap posts your path in the comments as a line of squares per try, the way daily puzzles are shared, showing what happened at each step but never where. The game also posts a daily comment with the day's deadliest trap. Your user flair shows a title that grows with your streak, plus your catches. The feed card shows the day's twist and how many explorers played and got out. Each day's post stays playable for a week as an archive, just for fun and outside the streak, and a practice room lets you replay any weekday or try the game without logging in.

It's fun even for the first player of the day, thanks to the house traps and the practice room, and it gets meaner and funnier the more people play.

How we built it

The game is built on Devvit Web, with React 19 on the client, Hono on the server, Redis for state and the Devvit scheduler for the daily post.

The rules live in one TypeScript module shared by the server, which runs the daily room, and the client, which runs practice. It is covered by 24 unit tests. The server never sends hidden pool positions while you play, and sends the death map only once you're out, so the answers can't be read from the network. Redis keeps the traps, stats, deaths and the deadliest trappers.

Every screen fits a phone without scrolling, checked from 320 pixels wide up to Reddit's desktop view.

The characters, pools, rooms, logo and board pieces were painted with ChatGPT's image generation from our own descriptions. A small script cuts the sheets apart, cleans the backgrounds and shrinks everything to WebP.

Music and a dungeon ambience play through the whole game, with sound effects for every step, coin and button, and separate switches for sound and music. All sound stops the moment you leave the game.

Challenges we ran into

Fairness with player-made levels was the biggest one. Players can pour anywhere, so a path search checks every trap, both when you choose a tile and when the room is built.

Not spoiling the room mattered just as much. Shared results show what happened but never where, the death map waits until you're out, and the feed card shows live numbers without dealing you a room.

The game also had to be fun from day one, since judges and early players open the post when almost nobody has played. The house traps and the practice room make it a real game even when you're alone.

Sound on phones took several tries. Phones only allow audio after a tap and pause timers in the background, and Reddit's app wouldn't load very small sounds built into the code, so now every sound ships as its own file and stops when you leave.

Accomplishments that we're proud of

A full daily loop: pick an element, walk the room, escape, pour a trap, see the death map, brag in the comments, get your flair, and come back to find out who your trap caught.

What we learned

How much a daily rhythm changes design. The room has to be fair to the first player and still surprising to the hundredth, and every shared result has to brag without spoiling.

What's next for Leave a Trap

A weekly recap post for the Hall of Trappers, moderator settings for room size and trap count, and more weekday twists and pools.

Credits

Music and sounds are CC0: "The Old Tower Inn" by RandomMind, "Loopable Dungeon Ambience" by JaggedStone, and Kenney's "50 RPG sound effects" and "85 Short music jingles", all on OpenGameArt. Fonts are Cinzel Decorative and Lora from Google Fonts, under the OFL.
