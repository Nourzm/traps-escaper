// Pure game rules, shared by the server (daily room) and the client (practice room).

export const WIDTH = 5;
export const HEIGHT = 7;
export const TILES = WIDTH * HEIGHT;
export const START = 32; // bottom middle
export const DOOR = 2; // top middle
export const LIVES = 3;
export const HOUSE_TRAPS = 5;
export const COMMUNITY_TRAPS = 4;

export type Trap = { tile: number; owner: string | null };

export type Phase = 'walk' | 'place' | 'done';

export type Run = {
  traps: Trap[];
  pos: number;
  lives: number;
  seen: number[];
  /** Trap tiles the player knows about: their own deaths and others' graves. */
  revealed: number[];
  phase: Phase;
  moves: number;
  escaped: boolean;
  placed: number | null;
};

export type MoveEvent =
  | { kind: 'step'; draft: boolean }
  | { kind: 'hit'; trap: Trap; dead: boolean }
  | { kind: 'escape' }
  | { kind: 'illegal' };

export function neighbors(tile: number): number[] {
  const col = tile % WIDTH;
  return [
    col > 0 ? tile - 1 : -1,
    col < WIDTH - 1 ? tile + 1 : -1,
    tile - WIDTH,
    tile + WIDTH,
  ].filter((n) => n >= 0 && n < TILES);
}

export function pathExists(blocked: ReadonlySet<number>): boolean {
  const queue = [START];
  const visited = new Set(queue);
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i]!;
    if (current === DOOR) return true;
    for (const next of neighbors(current)) {
      if (!visited.has(next) && !blocked.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

/** Tiles that may never hold a trap: the entrance, its doorstep and the exit. */
export function isProtected(tile: number): boolean {
  return tile === START || tile === DOOR || neighbors(START).includes(tile);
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

export function houseTraps(seed: number, count = HOUSE_TRAPS): number[] {
  const random = seededRandom(seed);
  const tiles = [...Array(TILES).keys()].filter((t) => !isProtected(t));
  const chosen = new Set<number>();
  for (const tile of shuffled(tiles, random)) {
    if (chosen.size === count) break;
    chosen.add(tile);
    if (!pathExists(chosen)) chosen.delete(tile);
  }
  return [...chosen];
}

/**
 * House traps plus up to COMMUNITY_TRAPS player traps, taken in the given
 * order. A trap that would overlap or seal the room is skipped.
 */
export function buildRoom(
  house: readonly number[],
  community: readonly Trap[]
): Trap[] {
  const traps: Trap[] = house.map((tile) => ({ tile, owner: null }));
  const blocked = new Set(house);
  let added = 0;
  for (const trap of community) {
    if (added === COMMUNITY_TRAPS) break;
    if (isProtected(trap.tile) || blocked.has(trap.tile)) continue;
    blocked.add(trap.tile);
    if (!pathExists(blocked)) {
      blocked.delete(trap.tile);
      continue;
    }
    traps.push(trap);
    added++;
  }
  return traps;
}

export function newRun(traps: Trap[], graves: number[] = []): Run {
  return {
    traps,
    pos: START,
    lives: LIVES,
    seen: [START],
    revealed: graves.filter((g) => traps.some((t) => t.tile === g)),
    phase: 'walk',
    moves: 0,
    escaped: false,
    placed: null,
  };
}

/** True when a trap sits directly beside the tile (the only clue a player gets). */
export function hasDraft(traps: readonly Trap[], tile: number): boolean {
  const around = neighbors(tile);
  return traps.some((t) => around.includes(t.tile));
}

export function applyMove(run: Run, tile: number): { run: Run; event: MoveEvent } {
  if (
    run.phase !== 'walk' ||
    !neighbors(run.pos).includes(tile) ||
    run.revealed.includes(tile)
  ) {
    return { run, event: { kind: 'illegal' } };
  }
  const moves = run.moves + 1;
  const trap = run.traps.find((t) => t.tile === tile);
  if (trap) {
    const lives = run.lives - 1;
    const dead = lives === 0;
    return {
      run: {
        ...run,
        moves,
        lives,
        pos: START,
        revealed: [...run.revealed, tile],
        phase: dead ? 'done' : 'walk',
      },
      event: { kind: 'hit', trap, dead },
    };
  }
  const seen = run.seen.includes(tile) ? run.seen : [...run.seen, tile];
  if (tile === DOOR) {
    return {
      run: { ...run, moves, seen, pos: tile, escaped: true, phase: 'place' },
      event: { kind: 'escape' },
    };
  }
  return {
    run: { ...run, moves, seen, pos: tile },
    event: { kind: 'step', draft: hasDraft(run.traps, tile) },
  };
}

export function canPlace(run: Run, tile: number): boolean {
  return (
    run.phase === 'place' &&
    Number.isInteger(tile) &&
    tile >= 0 &&
    tile < TILES &&
    !isProtected(tile) &&
    !run.traps.some((t) => t.tile === tile)
  );
}

export function placeTrap(run: Run, tile: number): Run {
  if (!canPlace(run, tile)) return run;
  return { ...run, placed: tile, phase: 'done' };
}

/** What the player is allowed to know. Hidden traps stay hidden while walking. */
export type RunView = {
  pos: number;
  lives: number;
  seen: { tile: number; draft: boolean }[];
  graves: Trap[];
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
  return {
    pos: run.pos,
    lives: run.lives,
    seen: run.seen.map((tile) => ({ tile, draft: hasDraft(run.traps, tile) })),
    graves: run.traps.filter((t) => run.revealed.includes(t.tile)),
    traps: run.phase === 'walk' ? null : run.traps,
    blocked:
      run.phase === 'place'
        ? [...Array(TILES).keys()].filter((t) => !canPlace(run, t))
        : [],
    phase: run.phase,
    moves: run.moves,
    escaped: run.escaped,
    placed: run.placed,
  };
}
