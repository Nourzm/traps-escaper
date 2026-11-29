import {
  applyMove,
  buildRoom,
  houseTraps,
  newRun,
  placeTrap,
  toView,
  type MoveEvent,
  type Run,
  type Trap,
  LIVES,
} from '../../shared/game';
import type { DailyState } from '../../shared/api';
import type { Store } from './store';

const DAY_MS = 86_400_000;
const FIRST_DAY = Math.floor(Date.UTC(2026, 10, 28) / DAY_MS);
const KEEP_SECONDS = 14 * 24 * 60 * 60;
const GRAVES_SHOWN = 2;

export type Player = { id: string; name: string };

/** Room number for a moment in time; a new room opens at 00:00 UTC. */
export function roomNumber(now: number): number {
  return Math.floor(now / DAY_MS) - FIRST_DAY + 1;
}

const keys = {
  run: (room: number, id: string) => `room:${room}:run:${id}`,
  traps: (room: number) => `room:${room}:traps`, // userId -> {tile, owner}
  served: (room: number) => `room:${room}:served`, // userId -> times dealt
  graves: (room: number) => `room:${room}:graves`, // zset of "tile|name"
  stats: (room: number) => `room:${room}:stats`,
  kills: (room: number) => `room:${room}:kills`, // zset name -> caught
  shared: (room: number) => `room:${room}:shared`,
  user: (id: string) => `user:${id}`, // streak, lastRoom
  caught: 'caught:all', // hash name -> lifetime catches
};

async function loadRun(
  store: Store,
  room: number,
  id: string
): Promise<Run | null> {
  const raw = await store.get(keys.run(room, id));
  return raw ? (JSON.parse(raw) as Run) : null;
}

async function saveRun(store: Store, room: number, id: string, run: Run) {
  await store.set(keys.run(room, id), JSON.stringify(run));
  await store.expire(keys.run(room, id), KEEP_SECONDS);
}

/** Player traps to deal from: today's, topped up with yesterday's early on. */
async function communityTraps(
  store: Store,
  room: number,
  player: Player
): Promise<{ id: string; trap: Trap; room: number }[]> {
  const out: { id: string; trap: Trap; room: number }[] = [];
  for (const day of [room, room - 1]) {
    const [traps, served] = await Promise.all([
      store.hGetAll(keys.traps(day)),
      store.hGetAll(keys.served(day)),
    ]);
    const entries = Object.entries(traps)
      .filter(([id]) => id !== player.id)
      // Least-dealt first so every trapper gets victims.
      .sort(
        ([a], [b]) =>
          Number(served[a] ?? 0) - Number(served[b] ?? 0) || a.localeCompare(b)
      );
    for (const [id, raw] of entries) {
      out.push({ id, trap: JSON.parse(raw) as Trap, room: day });
    }
  }
  return out;
}

async function openRun(
  store: Store,
  room: number,
  player: Player
): Promise<Run> {
  const existing = await loadRun(store, room, player.id);
  if (existing) return existing;

  const candidates = await communityTraps(store, room, player);
  const traps = buildRoom(
    houseTraps(room),
    candidates.map((c) => c.trap)
  );
  for (const c of candidates) {
    if (traps.includes(c.trap)) {
      await store.hIncrBy(keys.served(c.room), c.id, 1);
    }
  }
  const recent = await store.zTop(keys.graves(room), 20);
  const graves = [
    ...new Set(recent.map((g) => Number(g.member.split('|')[0]))),
  ]
    .filter((tile) => traps.some((t) => t.tile === tile))
    .slice(0, GRAVES_SHOWN);

  const run = newRun(traps, graves);
  await saveRun(store, room, player.id, run);
  return run;
}

async function streakFor(store: Store, room: number, id: string) {
  const user = await store.hGetAll(keys.user(id));
  const last = Number(user.lastRoom ?? 0);
  // A streak survives until a whole day is missed.
  return last >= room - 1 ? Number(user.streak ?? 0) : 0;
}

async function recordFinish(store: Store, room: number, id: string) {
  const user = await store.hGetAll(keys.user(id));
  const last = Number(user.lastRoom ?? 0);
  if (last === room) return;
  const streak = last === room - 1 ? Number(user.streak ?? 0) + 1 : 1;
  await store.hSet(keys.user(id), 'streak', String(streak));
  await store.hSet(keys.user(id), 'lastRoom', String(room));
}

export function shareText(room: number, run: Run): string | null {
  if (run.phase !== 'done') return null;
  const hearts = '♥'.repeat(run.lives) + '♡'.repeat(LIVES - run.lives);
  if (!run.escaped) return `Room #${room}: the room got me. ${hearts}`;
  const trap = run.placed === null ? '' : ' I left a trap behind. Watch your step.';
  return `Room #${room}: escaped in ${run.moves} steps. ${hearts}${trap}`;
}

export async function getState(
  store: Store,
  now: number,
  player: Player | null,
  { peek = false } = {}
): Promise<DailyState> {
  const room = roomNumber(now);
  // Peeking (the feed preview) must not deal the viewer a room.
  const run = !player
    ? null
    : peek
      ? await loadRun(store, room, player.id)
      : await openRun(store, room, player);
  const fallen: Record<number, string> = {};
  for (const { member } of await store.zTop(keys.graves(room), 50)) {
    const [tile, name] = member.split('|');
    fallen[Number(tile)] ??= name!;
  }
  const [stats, kills, totalCaught, streak, shared] = await Promise.all([
    store.hGetAll(keys.stats(room)),
    store.zTop(keys.kills(room), 5),
    player ? store.hGet(keys.caught, player.name) : undefined,
    player ? streakFor(store, room, player.id) : 0,
    player ? store.hGet(keys.shared(room), player.id) : undefined,
  ]);
  return {
    room,
    loggedIn: player !== null,
    username: player?.name ?? null,
    run: run ? toView(run) : null,
    fallen,
    avatars: {},
    stats: {
      players: Number(stats.players ?? 0),
      escaped: Number(stats.escaped ?? 0),
      died: Number(stats.died ?? 0),
    },
    streak,
    totalCaught: Number(totalCaught ?? 0),
    trappers: kills.map((k) => ({ name: k.member, caught: k.score })),
    shared: shared !== undefined,
    shareText: run ? shareText(room, run) : null,
  };
}

export async function move(
  store: Store,
  now: number,
  player: Player,
  tile: number
): Promise<{ event: MoveEvent; finished: boolean }> {
  const room = roomNumber(now);
  const before = await openRun(store, room, player);
  const { run, event } = applyMove(before, tile);
  if (event.kind === 'illegal') return { event, finished: false };

  await saveRun(store, room, player.id, run);
  if (before.moves === 0) await store.hIncrBy(keys.stats(room), 'players', 1);

  if (event.kind === 'hit') {
    await store.zAdd(keys.graves(room), `${tile}|${player.name}`, now);
    const owner = event.trap.owner;
    if (owner) {
      await store.zIncrBy(keys.kills(room), owner, 1);
      await store.hIncrBy(keys.caught, owner, 1);
    }
    if (event.dead) await store.hIncrBy(keys.stats(room), 'died', 1);
  }
  if (event.kind === 'escape') {
    await store.hIncrBy(keys.stats(room), 'escaped', 1);
  }
  const finished = run.phase !== 'walk';
  if (finished) await recordFinish(store, room, player.id);
  for (const key of [keys.graves, keys.stats, keys.kills]) {
    await store.expire(key(room), KEEP_SECONDS);
  }
  return { event, finished };
}

export async function place(
  store: Store,
  now: number,
  player: Player,
  tile: number
): Promise<boolean> {
  const room = roomNumber(now);
  const before = await openRun(store, room, player);
  const run = placeTrap(before, tile);
  if (run === before) return false;
  await saveRun(store, room, player.id, run);
  await store.hSet(
    keys.traps(room),
    player.id,
    JSON.stringify({ tile, owner: player.name })
  );
  await store.expire(keys.traps(room), KEEP_SECONDS);
  await store.expire(keys.served(room), KEEP_SECONDS);
  return true;
}

/** Claims the one result comment a player may post per room. */
export async function claimShare(
  store: Store,
  now: number,
  player: Player
): Promise<string | null> {
  const room = roomNumber(now);
  const run = await loadRun(store, room, player.id);
  const text = run ? shareText(room, run) : null;
  if (!text) return null;
  const first = await store.hSetNX(keys.shared(room), player.id, '1');
  await store.expire(keys.shared(room), KEEP_SECONDS);
  return first ? text : null;
}
