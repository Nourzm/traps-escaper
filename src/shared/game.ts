// Pure game rules, shared by the server (daily room) and the client (practice room).

export const LIVES = 3;

/** Each weekday (UTC) has its own twist on the room. Index = Date.getUTCDay(). */
export const WEEK = [
  'boss',
  'dark',
  'gold',
  'walls',
  'doors',
  'collapse',
  'big',
] as const;

export type Twist = (typeof WEEK)[number];

export const TWISTS: Record<Twist, { day: string; name: string; rule: string }> = {
  dark: {
    day: 'Monday',
    name: 'Dark room',
    rule: 'Pitch black. You only feel the draft where you stand.',
  },
  gold: {
    day: 'Tuesday',
    name: 'Gold rush',
    rule: 'Twice the gold, and every coin sits beside a trap.',
  },
  walls: {
    day: 'Wednesday',
    name: 'The maze',
    rule: 'Walls block the way. Fewer paths, deadlier traps.',
  },
  doors: {
    day: 'Thursday',
    name: 'Two doors',
    rule: 'Two exits. One of them is a trap.',
  },
  collapse: {
    day: 'Friday',
    name: 'Crumbling floor',
    rule: 'Tiles break behind you. No going back.',
  },
  big: {
    day: 'Saturday',
    name: 'The great hall',
    rule: 'A bigger room, five hearts, more player traps.',
  },
  boss: {
    day: 'Sunday',
    name: 'Hall of trappers',
    rule: "Built from the week's deadliest player traps.",
  },
};

export type Layout = {
  twist: Twist;
  width: number;
  height: number;
  start: number;
  doors: number[];
  walls: number[];
  coins: number[];
  lives: number;
  /** House traps dealt to everyone. */
  house: number;
  /** Most player traps one run can contain. */
  community: number;
};

/** The two elements a player can belong to. */
export const ELEMENTS = ['pyr', 'hydor'] as const;
export type Element = (typeof ELEMENTS)[number];
export type Look = 'girl' | 'boy';
export type Hero = { element: Element; look: Look };

export const HEROES: Record<Element, { word: string; meaning: string } & Record<Look, string>> = {
  pyr: { word: 'Pyr', meaning: 'fire', girl: 'Pyra', boy: 'Pyros' },
  hydor: { word: 'Hydor', meaning: 'water', girl: 'Hydora', boy: 'Hydoros' },
};

export const heroName = (hero: Hero) => HEROES[hero.element][hero.look];

/**
 * Every trap is a pool. The house pours poison, players pour tar by default,
 * and a player who carried enough gold out can pour an elemental pool instead,
 * which only catches the other element.
 */
export type TrapKind = 'poison' | 'tar' | 'lava' | 'water';

export const POOLS: Record<TrapKind, { name: string; harms: readonly Element[] }> = {
  poison: { name: 'poison', harms: ELEMENTS },
  tar: { name: 'tar', harms: ELEMENTS },
  lava: { name: 'lava', harms: ['hydor'] },
  water: { name: 'water', harms: ['pyr'] },
};

/** Gold a player must carry out to pour lava or water. */
export const POOL_COST = 3;

/** Pools a player may pour after escaping with this much gold. */
export const pourable = (carried: number): TrapKind[] =>
  carried >= POOL_COST ? ['tar', 'lava', 'water'] : ['tar'];

export type Trap = { tile: number; owner: string | null; kind?: TrapKind };

/** Older traps have no kind: house ones are poison, player ones tar. */
export const kindOf = (trap: Trap): TrapKind =>
  trap.kind ?? (trap.owner ? 'tar' : 'poison');

export const harms = (trap: Trap, element: Element) =>
  POOLS[kindOf(trap)].harms.includes(element);

export type Phase = 'walk' | 'place' | 'done';

export type Run = {
  layout: Layout;
  traps: Trap[];
  /** The player's element decides which pools are deadly. */
  element: Element;
  pos: number;
  lives: number;
  seen: number[];
  /** Trap tiles the player knows about: their own deaths and others' graves. */
  revealed: number[];
  /** Pools of the player's own element they have waded through safely. */
  waded: number[];
  /** Crumbling floor: tiles that broke behind the player since the last restart. */
  collapsed: number[];
  /** Coin tiles picked up. They only count if the player escapes. */
  coins: number[];
  phase: Phase;
  moves: number;
  escaped: boolean;
  placed: number | null;
  /** What the player poured on the tile they placed. */
  pour: TrapKind | null;
  /** What each step was like, in order: the spoiler-free trail shared in comments. */
  trail: Mark[];
};

/** One step of a run, as shared: it says what happened, never where. */
export type Mark = 'stone' | 'glow' | 'gold' | 'wade' | 'hit' | 'fall' | 'door';

export type MoveEvent =
  | { kind: 'step'; draft: boolean; coin: boolean }
  | { kind: 'hit'; trap: Trap; dead: boolean }
  | { kind: 'wade'; trap: Trap; draft: boolean; coin: boolean }
  | { kind: 'fall'; dead: boolean }
  | { kind: 'escape'; coin: boolean }
  | { kind: 'illegal' };

type Size = { width: number; height: number };

export const tileCount = (size: Size) => size.width * size.height;

export function neighbors(size: Size, tile: number): number[] {
  const col = tile % size.width;
  const count = tileCount(size);
  return [
    col > 0 ? tile - 1 : -1,
    col < size.width - 1 ? tile + 1 : -1,
    tile - size.width,
    tile + size.width,
  ].filter((n) => n >= 0 && n < count);
}

/** True when the entrance still reaches a door that isn't blocked. */
export function pathExists(layout: Layout, blocked: ReadonlySet<number>): boolean {
  const walls = new Set(layout.walls);
  const queue = [layout.start];
  const visited = new Set(queue);
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i]!;
    if (layout.doors.includes(current)) return true;
    for (const next of neighbors(layout, current)) {
      if (!visited.has(next) && !blocked.has(next) && !walls.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

/** Tiles that may never hold a trap: the entrance, its doorstep and the exits. */
export function isProtected(layout: Layout, tile: number): boolean {
  return (
    tile === layout.start ||
    layout.doors.includes(tile) ||
    neighbors(layout, layout.start).includes(tile)
  );
}

/** Small deterministic generator (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const SHAPES: Record<
  Twist,
  { big: boolean; house: number; community: number; coins: number; walls: number }
> = {
  dark: { big: false, house: 4, community: 4, coins: 3, walls: 0 },
  gold: { big: false, house: 5, community: 4, coins: 6, walls: 0 },
  walls: { big: false, house: 4, community: 4, coins: 3, walls: 7 },
  doors: { big: false, house: 4, community: 4, coins: 3, walls: 0 },
  collapse: { big: false, house: 4, community: 4, coins: 3, walls: 0 },
  big: { big: true, house: 8, community: 6, coins: 5, walls: 0 },
  boss: { big: false, house: 2, community: 7, coins: 3, walls: 0 },
};

/**
 * The fixed part of a room: its shape, walls, coins and house traps.
 * The same seed and twist always give the same room.
 */
export function makeRoom(
  seed: number,
  twist: Twist,
  extraHouse = 0
): { layout: Layout; house: Trap[] } {
  const random = seededRandom(seed);
  const shape = SHAPES[twist];
  const width = shape.big ? 7 : 5;
  const height = shape.big ? 9 : 7;
  const middle = Math.floor(width / 2);
  const layout: Layout = {
    twist,
    width,
    height,
    start: (height - 1) * width + middle,
    doors: twist === 'doors' ? [0, width - 1] : [middle],
    walls: [],
    coins: [],
    lives: shape.big ? 5 : LIVES,
    house: shape.house,
    community: shape.community,
  };
  const open = () =>
    [...Array(tileCount(layout)).keys()].filter(
      (t) => !isProtected(layout, t) && !layout.walls.includes(t)
    );

  for (const tile of shuffled(open(), random)) {
    if (layout.walls.length === shape.walls) break;
    layout.walls.push(tile);
    if (!pathExists(layout, new Set())) layout.walls.pop();
  }

  const blocked = new Set<number>();
  if (twist === 'doors') {
    // One exit is a trap. It counts for the draft, which is the clue.
    blocked.add(layout.doors[random() < 0.5 ? 0 : 1]!);
  }
  const target = blocked.size + shape.house + extraHouse;
  for (const tile of shuffled(open(), random)) {
    if (blocked.size === target) break;
    blocked.add(tile);
    if (!pathExists(layout, blocked)) blocked.delete(tile);
  }
  const house: Trap[] = [...blocked].map((tile) => ({
    tile,
    owner: null,
    kind: 'poison',
  }));

  // Gold sits beside the traps where it can, so grabbing it is a gamble.
  const free = shuffled(
    open().filter((t) => !blocked.has(t)),
    random
  );
  const risky = free.filter((t) => hasDraft(house, layout, t));
  const safe = free.filter((t) => !risky.includes(t));
  layout.coins = [...risky, ...safe].slice(0, shape.coins);

  return { layout, house };
}

/** Moves a tile between room sizes, centred and aligned to the entrance row. */
export function moveTile(tile: number, from: Size, to: Size): number | null {
  const x = (tile % from.width) + Math.floor((to.width - from.width) / 2);
  const y = Math.floor(tile / from.width) + (to.height - from.height);
  if (x < 0 || y < 0 || x >= to.width || y >= to.height) return null;
  return y * to.width + x;
}

/**
 * House traps plus up to layout.community player traps, taken in the given
 * order. A trap that would overlap, sit on a wall or seal the room is skipped.
 * Lava and water stay balanced (never more than one apart), so neither
 * element gets the harder room.
 */
export function buildRoom(
  layout: Layout,
  house: readonly Trap[],
  community: readonly Trap[]
): Trap[] {
  const traps: Trap[] = [...house];
  const blocked = new Set(house.map((t) => t.tile));
  const poured = { lava: 0, water: 0 };
  let added = 0;
  for (const trap of community) {
    if (added === layout.community) break;
    const kind = kindOf(trap);
    if (kind === 'lava' || kind === 'water') {
      const other = kind === 'lava' ? poured.water : poured.lava;
      if (poured[kind] + 1 - other > 1) continue;
    }
    const tile = trap.tile;
    if (
      !Number.isInteger(tile) ||
      tile < 0 ||
      tile >= tileCount(layout) ||
      isProtected(layout, tile) ||
      layout.walls.includes(tile) ||
      blocked.has(tile)
    ) {
      continue;
    }
    blocked.add(tile);
    if (!pathExists(layout, blocked)) {
      blocked.delete(tile);
      continue;
    }
    traps.push(trap);
    if (kind === 'lava' || kind === 'water') poured[kind]++;
    added++;
  }
  return traps;
}

export function newRun(
  layout: Layout,
  traps: Trap[],
  graves: number[] = [],
  element: Element = 'pyr'
): Run {
  return {
    layout,
    traps,
    element,
    pos: layout.start,
    lives: layout.lives,
    seen: [layout.start],
    revealed: graves.filter((g) => traps.some((t) => t.tile === g)),
    waded: [],
    collapsed: [],
    coins: [],
    phase: 'walk',
    moves: 0,
    escaped: false,
    placed: null,
    pour: null,
    trail: [],
  };
}

/** True when a trap sits directly beside the tile (the only clue a player gets). */
export function hasDraft(traps: readonly Trap[], size: Size, tile: number): boolean {
  const around = neighbors(size, tile);
  return traps.some((t) => around.includes(t.tile));
}

/** Tiles the player may step onto next. */
export function legalMoves(run: Run): number[] {
  if (run.phase !== 'walk') return [];
  // A known pool is off limits only if it can hurt you.
  const known = (n: number) =>
    run.revealed.includes(n) &&
    run.traps.some((t) => t.tile === n && harms(t, run.element));
  return neighbors(run.layout, run.pos).filter(
    (n) =>
      !run.layout.walls.includes(n) && !known(n) && !run.collapsed.includes(n)
  );
}

/** Back to the entrance with one heart less; a crumbled floor rebuilds itself. */
function restart(run: Run, moves: number): Run {
  const lives = run.lives - 1;
  return {
    ...run,
    moves,
    lives,
    pos: run.layout.start,
    collapsed: [],
    phase: lives === 0 ? 'done' : 'walk',
  };
}

/** The mark a move leaves on the trail. */
function markOf(event: MoveEvent): Mark | null {
  switch (event.kind) {
    case 'step':
      return event.coin ? 'gold' : event.draft ? 'glow' : 'stone';
    case 'wade':
      return 'wade';
    case 'hit':
      return 'hit';
    case 'fall':
      return 'fall';
    case 'escape':
      return 'door';
    default:
      return null;
  }
}

export function applyMove(run: Run, tile: number): { run: Run; event: MoveEvent } {
  const result = move(run, tile);
  const mark = markOf(result.event);
  if (!mark) return result;
  return { ...result, run: { ...result.run, trail: [...(run.trail ?? []), mark] } };
}

function move(run: Run, tile: number): { run: Run; event: MoveEvent } {
  if (!legalMoves(run).includes(tile)) {
    return { run, event: { kind: 'illegal' } };
  }
  const moves = run.moves + 1;
  const trap = run.traps.find((t) => t.tile === tile);
  if (trap && harms(trap, run.element)) {
    const next = restart({ ...run, revealed: [...run.revealed, tile] }, moves);
    return { run: next, event: { kind: 'hit', trap, dead: next.lives === 0 } };
  }
  const wade = trap && !run.waded.includes(tile) ? [...run.waded, tile] : run.waded;

  const coin = run.layout.coins.includes(tile) && !run.coins.includes(tile);
  const leaving =
    run.layout.twist === 'collapse' && run.pos !== run.layout.start
      ? [...run.collapsed, run.pos]
      : run.collapsed;
  const next: Run = {
    ...run,
    moves,
    pos: tile,
    seen: run.seen.includes(tile) ? run.seen : [...run.seen, tile],
    coins: coin ? [...run.coins, tile] : run.coins,
    collapsed: leaving,
    waded: wade,
  };

  if (run.layout.doors.includes(tile)) {
    return {
      run: { ...next, escaped: true, phase: 'place' },
      event: { kind: 'escape', coin },
    };
  }
  if (legalMoves(next).length === 0) {
    // Nowhere left to stand: the floor gives way.
    const fallen = restart(next, moves);
    return { run: fallen, event: { kind: 'fall', dead: fallen.lives === 0 } };
  }
  const draft = hasDraft(run.traps, run.layout, tile);
  return {
    run: next,
    event: trap ? { kind: 'wade', trap, draft, coin } : { kind: 'step', draft, coin },
  };
}

export function canPlace(run: Run, tile: number, kind: TrapKind = 'tar'): boolean {
  return (
    run.phase === 'place' &&
    pourable(gold(run)).includes(kind) &&
    Number.isInteger(tile) &&
    tile >= 0 &&
    tile < tileCount(run.layout) &&
    !isProtected(run.layout, tile) &&
    !run.layout.walls.includes(tile) &&
    !run.traps.some((t) => t.tile === tile) &&
    // Never seal the room: a way to the door must remain that crosses no pool at all.
    pathExists(run.layout, new Set([...run.traps.map((t) => t.tile), tile]))
  );
}

export function placeTrap(run: Run, tile: number, kind: TrapKind = 'tar'): Run {
  if (!canPlace(run, tile, kind)) return run;
  return { ...run, placed: tile, pour: kind, phase: 'done' };
}

/** Gold that counts: only what you carried out of the room. */
export const gold = (run: Run) => (run.escaped ? run.coins.length : 0);

/** What the player is allowed to see. */
export type RunView = {
  width: number;
  height: number;
  twist: Twist;
  element: Element;
  start: number;
  doors: number[];
  walls: number[];
  /** Pools of your own element you've waded through. */
  waded: Trap[];
  /** Pools you may pour now; only filled while placing. */
  pourable: TrapKind[];
  pour: TrapKind | null;
  /** Coins still on the floor that the player can see. */
  coins: number[];
  /** Coins carried; they count only if the player escapes. */
  carried: number;
  maxLives: number;
  pos: number;
  lives: number;
  /** Visited tiles. draft is null when it's too dark to tell. */
  seen: { tile: number; draft: boolean | null }[];
  graves: Trap[];
  collapsed: number[];
  /** Tiles the player may step onto now. */
  options: number[];
  /** Every trap in the room; only filled once the walk is over. */
  traps: Trap[] | null;
  /** Tiles where a new trap may not go; only filled while placing. */
  blocked: number[];
  phase: Phase;
  moves: number;
  escaped: boolean;
  placed: number | null;
};

export function toView(run: Run): RunView {
  const { layout } = run;
  const walking = run.phase === 'walk';
  const dark = layout.twist === 'dark' && walking;
  const near = [run.pos, ...neighbors(layout, run.pos)];
  return {
    width: layout.width,
    height: layout.height,
    twist: layout.twist,
    element: run.element,
    start: layout.start,
    doors: layout.doors,
    walls: layout.walls,
    waded: run.traps.filter((t) => run.waded.includes(t.tile)),
    pourable: run.phase === 'place' ? pourable(gold(run)) : [],
    pour: run.pour,
    coins: layout.coins.filter(
      (t) => !run.coins.includes(t) && (!dark || near.includes(t))
    ),
    carried: run.coins.length,
    maxLives: layout.lives,
    pos: run.pos,
    lives: run.lives,
    seen: run.seen.map((tile) => ({
      tile,
      draft:
        dark && tile !== run.pos ? null : hasDraft(run.traps, layout, tile),
    })),
    graves: run.traps.filter((t) => run.revealed.includes(t.tile)),
    collapsed: run.collapsed,
    options: legalMoves(run),
    traps: walking ? null : run.traps,
    blocked:
      run.phase === 'place'
        ? [...Array(tileCount(layout)).keys()].filter((t) => !canPlace(run, t))
        : [],
    phase: run.phase,
    moves: run.moves,
    escaped: run.escaped,
    placed: run.placed,
  };
}
