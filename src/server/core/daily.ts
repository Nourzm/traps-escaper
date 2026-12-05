import {
  applyMove,
  buildRoom,
  ELEMENTS,
  gold,
  heroName,
  makeRoom,
  moveTile,
  newRun,
  placeTrap,
  toView,
  TWISTS,
  WEEK,
  type Hero,
  type Layout,
  type Mark,
  type MoveEvent,
  type Run,
  type Trap,
  type TrapKind,
  type Twist,
} from '../../shared/game';
import type { DailyState, Death } from '../../shared/api';
import type { Store } from './store';

const DAY_MS = 86_400_000;
const FIRST_DAY = Math.floor(Date.UTC(2026, 10, 28) / DAY_MS);
const KEEP_SECONDS = 14 * 24 * 60 * 60;
/** How many recent deaths the death map counts. */
const DEATHS_COUNTED = 1000;

export type Player = { id: string; name: string };

/** Room number for a moment in time; a new room opens at 00:00 UTC. */
export function roomNumber(now: number): number {
  return Math.floor(now / DAY_MS) - FIRST_DAY + 1;
}

/** Each room's twist follows the weekday it opens on (UTC). */
export function twistFor(room: number): Twist {
  return WEEK[new Date((FIRST_DAY + room - 1) * DAY_MS).getUTCDay()]!;
}

export const roomOf = (room: number) => makeRoom(room, twistFor(room));

const keys = {
  run: (room: number, id: string) => `room:${room}:run:${id}`,
  traps: (room: number) => `room:${room}:traps`, // userId -> {tile, owner}
  served: (room: number) => `room:${room}:served`, // userId -> times dealt
  graves: (room: number) => `room:${room}:graves`, // zset of "tile|name"
  stats: (room: number) => `room:${room}:stats`,
  kills: (room: number) => `room:${room}:kills`, // zset name -> caught
  gold: (room: number) => `room:${room}:gold`, // zset name -> coins carried out
  shared: (room: number) => `room:${room}:shared`,
  user: (id: string) => `user:${id}`, // streak, lastRoom
  caught: 'caught:all', // hash name -> lifetime catches
  post: (room: number) => `room:${room}:post`, // the day's post link
  postRoom: (postId: string) => `post:${postId}:room`, // which room a post plays
};

async function loadRun(
  store: Store,
  room: number,
  id: string
): Promise<Run | null> {
  const raw = await store.get(keys.run(room, id));
  if (!raw) return null;
  const run = JSON.parse(raw) as Partial<Run>;
  // Runs saved before rooms had layouts are dropped and dealt again.
  if (!run.layout) return null;
  // Runs saved before elements existed are fire runs with nothing waded;
  // runs saved before trails start with an empty one.
  return { element: 'pyr', waded: [], pour: null, trail: [], ...run } as Run;
}

/** The character a player picked, if they have picked one. */
export async function heroOf(store: Store, id: string): Promise<Hero | null> {
  const user = await store.hGetAll(keys.user(id));
  const element = ELEMENTS.find((e) => e === user.element);
  const look = user.look === 'girl' || user.look === 'boy' ? user.look : null;
  return element && look ? { element, look } : null;
}

/** Saves the player's character. Today's run follows it until the first step. */
export async function setHero(
  store: Store,
  now: number,
  player: Player,
  hero: Hero
): Promise<void> {
  await store.hSet(keys.user(player.id), 'element', hero.element);
  await store.hSet(keys.user(player.id), 'look', hero.look);
  const room = roomNumber(now);
  const run = await loadRun(store, room, player.id);
  if (run && run.moves === 0) {
    await saveRun(store, room, player.id, { ...run, element: hero.element });
  }
}

async function saveRun(store: Store, room: number, id: string, run: Run) {
  await store.set(keys.run(room, id), JSON.stringify(run));
  await store.expire(keys.run(room, id), KEEP_SECONDS);
}

type Candidate = { id: string; trap: Trap; room: number };

/** All player traps set in a room, moved onto today's floor plan. */
async function trapsFrom(
  store: Store,
  day: number,
  layout: Layout,
  player: Player
): Promise<(Candidate & { served: number })[]> {
  const [traps, served] = await Promise.all([
    store.hGetAll(keys.traps(day)),
    store.hGetAll(keys.served(day)),
  ]);
  const from = roomOf(day).layout;
  return Object.entries(traps).flatMap(([id, raw]) => {
    if (id === player.id) return [];
    const trap = JSON.parse(raw) as Trap;
    const tile = moveTile(trap.tile, from, layout);
    if (tile === null) return [];
    return [
      {
        id,
        trap: { ...trap, tile },
        room: day,
        served: Number(served[id] ?? 0),
      },
    ];
  });
}

/** Player traps to deal from, best first. */
async function communityTraps(
  store: Store,
  room: number,
  layout: Layout,
  player: Player
): Promise<Candidate[]> {
  if (layout.twist === 'boss') {
    // Sunday: the traps of the week's deadliest trappers, deadliest first.
    const week = [...Array(7).keys()].map((i) => room - i);
    const caught = new Map<string, number>();
    for (const day of week) {
      for (const { member, score } of await store.zTop(keys.kills(day), 50)) {
        caught.set(member, (caught.get(member) ?? 0) + score);
      }
    }
    const all = (
      await Promise.all(
        week.map((day) => trapsFrom(store, day, layout, player))
      )
    ).flat();
    return all.sort(
      (a, b) =>
        (caught.get(b.trap.owner ?? '') ?? 0) -
          (caught.get(a.trap.owner ?? '') ?? 0) ||
        b.room - a.room ||
        a.served - b.served
    );
  }
  // Other days: today's traps, topped up with yesterday's early on.
  // Least-dealt first so every trapper gets victims.
  const out: Candidate[] = [];
  for (const day of [room, room - 1]) {
    const traps = await trapsFrom(store, day, layout, player);
    traps.sort((a, b) => a.served - b.served || a.id.localeCompare(b.id));
    out.push(...traps);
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

  const twist = twistFor(room);
  const { layout, house } = roomOf(room);
  const candidates = await communityTraps(store, room, layout, player);
  let traps = buildRoom(
    layout,
    house,
    candidates.map((c) => c.trap)
  );
  const short = layout.house + layout.community - traps.length;
  if (twist === 'boss' && short > 0) {
    // A quiet week: the house fills the empty spots so Sunday stays hard.
    const taken = new Set(traps.map((t) => t.tile));
    const extra = makeRoom(room, twist, short + 4).house.filter(
      (t) => !taken.has(t.tile) && !layout.coins.includes(t.tile)
    );
    traps = buildRoom({ ...layout, community: short }, traps, extra);
  }
  for (const c of candidates) {
    if (traps.includes(c.trap)) {
      await store.hIncrBy(keys.served(c.room), c.id, 1);
    }
  }
  // Others' deaths stay hidden until you're out: the glow is the only hint.
  const hero = await heroOf(store, player.id);
  const run = newRun(layout, traps, [], hero?.element);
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

export type Roundup = {
  players: number;
  escaped: number;
  died: number;
  trapper: { name: string; caught: number } | null;
  richest: { name: string; gold: number } | null;
};

/**
 * The game's own pinned comment on the day's post: what kind of room it is,
 * and how the day is going, so the thread has a centre.
 */
export function roundupText(room: number, day: Roundup): string {
  const twist = TWISTS[twistFor(room)];
  const lines = [
    `**Room #${room}, ${twist.day}: ${twist.name}.** ${twist.rule}`,
  ];
  if (day.players === 0) {
    lines.push(
      'Nobody has tried it yet. Be the first explorer, and the first to leave a trap.'
    );
  } else {
    const people =
      day.players === 1 ? '1 explorer' : `${day.players} explorers`;
    lines.push(
      `So far: ${people} · ${day.escaped} got out · ${day.died} caught by the room.`
    );
    const best = [
      day.trapper && day.trapper.caught > 0
        ? `Deadliest trapper: ${day.trapper.name} (${day.trapper.caught} caught)`
        : null,
      day.richest && day.richest.gold > 0
        ? `Richest escape: ${day.richest.name} (${day.richest.gold} gold)`
        : null,
    ].filter(Boolean);
    if (best.length) lines.push(best.join('  \n'));
  }
  lines.push(
    'Escape, pour a trap for the next player, then brag with your squares below. A new room opens at 00:00 UTC.'
  );
  return lines.join('\n\n');
}

/** A room's numbers for its post's pinned comment (today's by default). */
export async function roundup(
  store: Store,
  now: number,
  room = roomNumber(now)
): Promise<{ room: number; text: string }> {
  const [stats, kills, gold] = await Promise.all([
    store.hGetAll(keys.stats(room)),
    store.zTop(keys.kills(room), 1),
    store.zTop(keys.gold(room), 1),
  ]);
  const text = roundupText(room, {
    players: Number(stats.players ?? 0),
    escaped: Number(stats.escaped ?? 0),
    died: Number(stats.died ?? 0),
    trapper: kills[0]
      ? { name: kills[0].member, caught: kills[0].score }
      : null,
    richest: gold[0] ? { name: gold[0].member, gold: gold[0].score } : null,
  });
  return { room, text };
}

/** Streak titles shown in flair: a visible reason to come back tomorrow. */
const TITLES: [days: number, title: string][] = [
  [14, 'Master Trapper'],
  [7, 'Trapper'],
  [3, 'Apprentice'],
  [0, 'Explorer'],
];

/** The player's flair, for example "Trapper · 8 day streak · 12 caught". */
export function flairText(streak: number, caught: number): string {
  const title = TITLES.find(([days]) => streak >= days)![1];
  return `${title} · ${streak} day streak · ${caught} caught`;
}

/** How each step looks in a shared comment: what happened, never where. */
const SQUARE: Record<Mark, string> = {
  stone: '🟫', // dry stone, nothing beside it
  glow: '🟧', // the glow: a pool right beside
  gold: '🟨',
  wade: '🟪', // waded through a pool of your own element
  hit: '💀',
  fall: '🕳️',
  door: '🚪',
};

const TRIES = ['1st try', '2nd try', '3rd try', '4th try', '5th try'];

/**
 * The run as a path: one line per life, each square one step in order, so it
 * reads as the way you walked, not as a picture of the room.
 */
export function trailRows(run: Run): string {
  const lives: Mark[][] = [[]];
  for (const mark of run.trail ?? []) {
    lives.at(-1)!.push(mark);
    // A pool or the floor sends you back to the start: a new life, a new line.
    if (mark === 'hit' || mark === 'fall') lives.push([]);
  }
  const lines = lives
    .filter((steps) => steps.length > 0)
    .map(
      (steps, i) =>
        `${TRIES[i] ?? `Try ${i + 1}`}: ${steps.map((m) => SQUARE[m]).join('')}`
    );
  // Two spaces end a line in Reddit's comment markdown.
  return lines.join('  \n');
}
export function shareText(
  room: number,
  run: Run,
  hero: Hero | null = null
): string | null {
  if (run.phase !== 'done') return null;
  const as = hero ? ` as ${heroName(hero)}` : '';
  const title = `Room #${room} (${TWISTS[run.layout.twist].name})${as}`;
  const grid = trailRows(run);
  if (!run.escaped) return `${title}: the room got me.\n\n${grid}`;
  const coins = gold(run);
  const haul = coins ? ` with ${coins} gold` : '';
  const trap =
    run.placed === null ? '' : ' I left a trap behind. Watch your step.';
  return `${title}: escaped in ${run.moves} steps${haul}.${trap}\n\n${grid}`;
}

/** Remembers which post is a room's, for the archive and "Today's room". */
export async function savePost(
  store: Store,
  room: number,
  url: string,
  postId: string
) {
  await store.set(keys.post(room), url);
  await store.expire(keys.post(room), KEEP_SECONDS);
  await store.set(keys.postRoom(postId), String(room));
  await store.expire(keys.postRoom(postId), KEEP_SECONDS);
}

/** The room a post was made for, if we recorded it. */
export async function roomOfPost(
  store: Store,
  postId: string
): Promise<number | null> {
  const saved = await store.get(keys.postRoom(postId));
  return saved ? Number(saved) : null;
}

/** How many past days' rooms stay playable in the archive. */
export const ARCHIVE_DAYS = 7;

/**
 * The room a post plays: its own day's, while it is still in the archive.
 * Anything else (no post, a future room, a room too old) plays today's.
 */
export function playableRoom(now: number, wanted?: number | null): number {
  const today = roomNumber(now);
  if (!wanted || wanted > today || today - wanted >= ARCHIVE_DAYS) return today;
  return wanted;
}

export async function getState(
  store: Store,
  now: number,
  player: Player | null,
  {
    peek = false,
    room = roomNumber(now),
  }: { peek?: boolean; room?: number } = {}
): Promise<DailyState> {
  const today = roomNumber(now);
  // Peeking (the feed preview) must not deal the viewer a room.
  const run = !player
    ? null
    : peek
      ? await loadRun(store, room, player.id)
      : await openRun(store, room, player);
  // Every death tile is a trap, so the death map waits until you're out.
  const byTile = new Map<number, Death>();
  if (run && run.phase !== 'walk') {
    for (const { member } of await store.zTop(
      keys.graves(room),
      DEATHS_COUNTED
    )) {
      const [tile, name] = member.split('|');
      const death = byTile.get(Number(tile)) ?? {
        tile: Number(tile),
        count: 0,
        names: [],
      };
      death.count++;
      if (death.names.length < 3) death.names.push(name!);
      byTile.set(death.tile, death);
    }
  }
  const deaths = [...byTile.values()].sort((a, b) => b.count - a.count);
  const [stats, kills, richest, totalCaught, streak, shared, hero] =
    await Promise.all([
      store.hGetAll(keys.stats(room)),
      store.zTop(keys.kills(room), 5),
      store.zTop(keys.gold(room), 3),
      player ? store.hGet(keys.caught, player.name) : undefined,
      // The streak is always today's, whichever room is open.
      player ? streakFor(store, today, player.id) : 0,
      player ? store.hGet(keys.shared(room), player.id) : undefined,
      player ? heroOf(store, player.id) : null,
    ]);
  // News for when you come back: catches since you were last told.
  let caughtSince = 0;
  if (player && !peek) {
    const told = Number(
      (await store.hGet(keys.user(player.id), 'toldCaught')) ?? 0
    );
    caughtSince = Math.max(0, Number(totalCaught ?? 0) - told);
    if (caughtSince > 0) {
      await store.hSet(keys.user(player.id), 'toldCaught', String(totalCaught));
    }
  }
  // The archive: the last few days' rooms, with their posts where we know them.
  const days = [...Array(ARCHIVE_DAYS).keys()]
    .map((i) => today - i)
    .filter((r) => r >= 1);
  const urls = await Promise.all(days.map((r) => store.get(keys.post(r))));
  const archive = days.map((r, i) => ({
    room: r,
    twist: twistFor(r),
    url: urls[i] ?? null,
  }));
  return {
    room,
    today,
    todayUrl: urls[0] ?? null,
    archive,
    twist: twistFor(room),
    caughtSince,
    loggedIn: player !== null,
    username: player?.name ?? null,
    hero,
    run: run ? toView(run) : null,
    deaths,
    avatars: {},
    stats: {
      players: Number(stats.players ?? 0),
      escaped: Number(stats.escaped ?? 0),
      died: Number(stats.died ?? 0),
    },
    streak,
    totalCaught: Number(totalCaught ?? 0),
    trappers: kills.map((k) => ({ name: k.member, caught: k.score })),
    richest: richest.map((r) => ({ name: r.member, gold: r.score })),
    shared: shared !== undefined,
    shareText: run ? shareText(room, run, hero) : null,
  };
}

export async function move(
  store: Store,
  now: number,
  player: Player,
  tile: number,
  room = roomNumber(now)
): Promise<{ event: MoveEvent; finished: boolean }> {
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
  }
  if ((event.kind === 'hit' || event.kind === 'fall') && event.dead) {
    await store.hIncrBy(keys.stats(room), 'died', 1);
  }
  if (event.kind === 'escape') {
    await store.hIncrBy(keys.stats(room), 'escaped', 1);
    const coins = gold(run);
    if (coins > 0) await store.zAdd(keys.gold(room), player.name, coins);
  }
  const finished = run.phase !== 'walk';
  // Only today's room counts towards the streak; the archive is for fun.
  if (finished && room === roomNumber(now))
    await recordFinish(store, room, player.id);
  for (const key of [keys.graves, keys.stats, keys.kills, keys.gold]) {
    await store.expire(key(room), KEEP_SECONDS);
  }
  return { event, finished };
}

export async function place(
  store: Store,
  now: number,
  player: Player,
  tile: number,
  kind: TrapKind = 'tar',
  room = roomNumber(now)
): Promise<boolean> {
  const before = await openRun(store, room, player);
  const run = placeTrap(before, tile, kind);
  if (run === before) return false;
  await saveRun(store, room, player.id, run);
  const trap: Trap = { tile, owner: player.name, kind };
  await store.hSet(keys.traps(room), player.id, JSON.stringify(trap));
  await store.expire(keys.traps(room), KEEP_SECONDS);
  await store.expire(keys.served(room), KEEP_SECONDS);
  return true;
}

/**
 * For moderators testing their game: forget a player's run in today's room,
 * with their trap and their comment, so they can play it again from the start.
 */
export async function resetRun(store: Store, now: number, player: Player) {
  const room = roomNumber(now);
  await store.del(keys.run(room, player.id));
  await store.hDel(keys.traps(room), player.id);
  await store.hDel(keys.shared(room), player.id);
}

/** Claims the one result comment a player may post per room. */
export async function claimShare(
  store: Store,
  now: number,
  player: Player,
  room = roomNumber(now)
): Promise<string | null> {
  const run = await loadRun(store, room, player.id);
  const text = run
    ? shareText(room, run, await heroOf(store, player.id))
    : null;
  if (!text) return null;
  const first = await store.hSetNX(keys.shared(room), player.id, '1');
  await store.expire(keys.shared(room), KEEP_SECONDS);
  return first ? text : null;
}
