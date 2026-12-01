# Art prompts for Leave a Trap

Paste these into ChatGPT (or any image model) and save each result into `art/incoming/` with the
**exact filename** given. Then tell Claude, and it will resize, compress and place them in the game.

## How to get a consistent set

1. Use **one ChatGPT chat** for everything, so the style stays the same.
2. Paste the **style guide** below first, on its own, and say "Use this style for every image I ask for next."
3. Then paste the prompts one at a time. If an image comes out off-style, reply
   "Same style as the previous images, please redo."
4. For anything marked **transparent**, say "transparent background, PNG" (ChatGPT supports this).
   If it gives you a solid background anyway, still save it; Claude can cut it out if it's a plain colour.
5. Don't mention any existing game by name in your prompts. Our characters, names and look are our own.

Free ChatGPT accounts can only make a few images a day, so do them in the order below: the
**must have** list first.

---

## Style guide (paste first)

> Style for a mobile puzzle game called "Leave a Trap": hand-painted 2D fantasy art, like a
> polished storybook adventure game. Ancient Greek temple ruins mixed with an overgrown forest
> dungeon. Warm torchlight, soft painted shading, crisp readable shapes, slightly cute proportions,
> rich but not neon colours. Stone is warm grey-brown, gold is polished and bevelled. No text unless
> I ask for it, no watermark, no signature, no UI elements, no frames or borders.

---

## Must have

### 1. Characters (transparent, 1024 × 1024, square)

Four young temple acolytes, about 10–12 years old, chibi proportions (big head, small body),
standing facing the viewer, full body, centred, transparent background. Same pose and same size in
all four so they line up.

- `hero-pyra.png`
  > A girl of fire named Pyra: long flowing copper-red hair with orange highlights, a gold circlet with
  > a small flame emblem, an ankle-length ancient Greek chiton in deep orange and red with a gold sash,
  > holding a small glowing orange fire orb in one hand, a soft orange aura. Friendly, brave smile.
  > Transparent background.
- `hero-pyros.png`
  > A boy of fire named Pyros: short spiky red-orange hair like flames, a gold circlet with a small
  > flame emblem, a short knee-length ancient Greek tunic in orange and red with a gold belt, leather
  > sandals, holding a small glowing orange fire orb, a soft orange aura. Confident grin.
  > Transparent background.
- `hero-hydora.png`
  > A girl of water named Hydora: long wavy deep-blue hair with teal highlights, a silver-gold circlet
  > with a small water-drop emblem, an ankle-length ancient Greek chiton in sea blue and white with a
  > gold sash, holding a small glowing blue water orb, a soft blue aura. Calm, clever smile.
  > Transparent background.
- `hero-hydoros.png`
  > A boy of water named Hydoros: short spiky dark-blue hair with teal tips, a silver-gold circlet with
  > a small water-drop emblem, a short knee-length ancient Greek tunic in sea blue and white with a gold
  > belt, leather sandals, holding a small glowing blue water orb, a soft blue aura. Cheerful grin.
  > Transparent background.

### 2. Pools, seen from straight above (transparent, 512 × 512)

Each is an irregular round puddle sitting in a shallow hole in stone, seen from directly above
(top-down), filling about 80% of the image, transparent background around it.

- `pool-poison.png` — bubbling bright green poison, a few bubbles and thin green fumes.
- `pool-tar.png` — thick glossy black tar with a purple-grey sheen and one slow bubble.
- `pool-lava.png` — glowing molten lava, orange and yellow with dark cooling crust cracks.
- `pool-water.png` — clear deep-blue water with soft ripples and a bright highlight.

### 3. Room backgrounds (portrait, 1024 × 1792)

Portrait backgrounds for a phone screen. **The middle 80% must be calm and dark** (a plain stone
floor or wall in shadow), because the game board sits on top of it. Put all the detail at the
**edges, top and bottom**. Seen from the front, like standing in the room.

- `bg-crypt.png` (Monday)
  > A cold underground crypt: blue-grey stone block walls, cobwebs in the top corners, faint blue
  > moonlight from a crack above, a few old candles at the bottom edges. Centre dark and plain.
- `bg-treasury.png` (Tuesday)
  > A temple treasury: warm golden stone walls, two marble columns at the far left and right edges,
  > heaps of gold coins and a few jewels along the bottom, warm torchlight from above. Centre dark and plain.
- `bg-forest.png` (Wednesday)
  > An overgrown forest maze inside ruins: mossy green stone walls, vines and leaves hanging from the
  > top, ferns and roots along the bottom, green-tinted light through leaves. Centre dark and plain.
- `bg-temple.png` (Thursday)
  > An ancient Greek temple hall: sandstone walls, two fluted columns at the left and right edges, a
  > carved frieze along the top, two bronze braziers with flames at the bottom corners. Centre dark and plain.
- `bg-volcano.png` (Friday)
  > A crumbling vault inside a volcano: dark reddish stone, glowing lava cracks along the bottom,
  > drifting embers, red-orange glow from below. Centre dark and plain.
- `bg-marble.png` (Saturday)
  > A grand marble hall: pale grey and white marble, tall columns at the far edges, statues in
  > shadowy alcoves, cool daylight from high windows. Centre dark and plain.
- `bg-trappers.png` (Sunday)
  > A sinister hall of trap-makers: dark purple stone, a glowing violet rune circle on the floor at the
  > bottom, hanging chains, purple torch flames at the edges. Centre dark and plain.

### 4. Title logo (transparent, 1536 × 512, wide)

- `logo.png`
  > The words "LEAVE A TRAP" as a game logo, in carved, bevelled, polished gold capital letters with a
  > classical Greek serif style, dark bronze edges, a soft glow and a strong drop shadow. A small flame
  > on the left and a small water drop on the right. Transparent background. Spell it exactly:
  > LEAVE A TRAP.

(If the spelling comes out wrong, ask again; image models sometimes mangle letters.)

---

## Nice to have

### 5. Board pieces (transparent, 512 × 512, straight top-down unless noted)

- `tile-floor.png` — one square worn stone floor tile, top-down, fills the whole image edge to edge (not transparent).
- `wall.png` — a block of mossy stone wall, a raised square pillar seen from above at a slight angle.
- `door.png` — a heavy wooden door with iron bands in a stone arch, seen from the front.
- `coin.png` — one shiny gold coin with a tiny skull stamped on it, slight angle.
- `grave.png` — a small cracked stone gravestone with moss, seen from the front.
- `crack.png` — a broken, collapsed hole in a stone floor tile, top-down.
- `heart.png` — a red gem heart with a gold rim (a life).
- `skull.png` — a small cartoon skull, not scary.

### 6. Feed card background (landscape, 1536 × 1024)

- `bg-feed.png`
  > The entrance of an ancient temple ruin at night, a big stone archway with a heavy wooden door in the
  > middle, torches on both sides, vines on the stone, gold coins scattered on the steps. Leave the
  > middle-bottom area plain so text can sit on it.

---

## Intro screen (the post in the Reddit feed)

### 7. Full mockup, to agree on the look (1024 × 1536, portrait)

- `mock-intro.png`
  > Design the intro screen of a mobile game called "Leave a Trap", as a finished screenshot, in
  > exactly the same painted style as the rooms, heroes and logo you already made. It is the first
  > thing people see in their Reddit feed, so it must be readable at a glance on a phone.
  >
  > Layout, top to bottom:
  > 1. Background: the temple ruin at night with torches, stone and vines, darker in the middle.
  > 2. The "LEAVE A TRAP" logo exactly as you drew it (gold letters on the stone plaque, flame left,
  >    water drop right), big, near the top.
  > 3. Under it, a small scene: Pyra (fire girl) on the left and Hydoros (water boy) on the right,
  >    either side of the heavy wooden door in its stone arch, with a bubbling green poison pool in
  >    front of the door.
  > 4. One short line of text: "Escape today's room, then pour a trap for the next player."
  > 5. A small carved stone tablet showing today's room: "TUESDAY · GOLD RUSH" as a heading and
  >    "Twice the gold, and every coin sits beside a trap." under it.
  > 6. A small line: "Room #4 · 3 escaped · 0 died".
  > 7. The start button "ENTER THE ROOM" made in the same style as the logo: carved gold letters on
  >    a stone plaque with a little flame and water drop, clearly a button you can tap.
  >
  > Use at most two typefaces (one decorative for headings and the button, one plain and very
  > readable for sentences) and a small, consistent set of text colours. Spell every word exactly
  > as written.
  >
  > After the image, list the fonts you'd pick (real free Google Fonts that look closest), and the
  > hex colours for: headings, normal text, small text, the tablet, and the button.

### 8. The start button on its own (transparent, 1536 × 512, wide)

- `button.png`
  > The "ENTER THE ROOM" button from the intro screen, alone, fully transparent background: a wide
  > carved stone plaque with mossy edges, a small flame on the left end and a small blue water drop
  > on the right end, and the words ENTER THE ROOM in the same carved, bevelled gold letters as the
  > logo. Spell it exactly: ENTER THE ROOM.
- `button-blank.png`
  > The same stone plaque button again with NO words on it at all (empty stone face), fully
  > transparent background, so other words can be written on it.

---

## Where each one goes

| File | Used for |
| --- | --- |
| `hero-*.png` | character picker, the player on the board, the top-left badge, the feed card |
| `pool-*.png` | every trap on the board, the pour picker, hit messages |
| `bg-*.png` | the room behind the board, one per weekday |
| `logo.png` | the feed card title |
| board pieces | tiles, walls, doors, coins, graves, broken floor, lives |
| `bg-feed.png` | the feed card |

Claude will turn each image into a small WebP (keeping the whole game light enough for Reddit)
and keep the current drawn art as a fallback for anything you don't make.
