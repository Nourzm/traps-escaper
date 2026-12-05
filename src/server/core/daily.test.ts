import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMove,
  buildRoom,
  gold,
  isProtected,
  makeRoom,
  moveTile,
  neighbors,
  newRun,
  pathExists,
  placeTrap,
  tileCount,
  toView,
  WEEK,
  type Layout,
  type Run,
  type RunView,
  type Trap,
} from '../../shared/game';
import {
  claimShare,
  flairText,
  getState,
  ARCHIVE_DAYS,
  move,
  playableRoom,
  resetRun,
  roundup,
  roundupText,
  place,
  roomNumber,
  roomOf,
  setHero,
  twistFor,
} from './daily';
import { memoryStore } from './memory-store';
import type { Store } from './store';

const DAY = 86_400_000;
// Tue 1 Dec 2026, a Gold rush day.
const NOW = Date.UTC(2026, 11, 1, 12);
const ada = { id: 't2_ada', name: 'ada' };
const bob = { id: 't2_bob', name: 'bob' };

/** Shortest route from the entrance to a real door, or to `goal`. */
function route(layout: Layout, blocked: number[], goal?: number): number[] {
  const prev = new Map<number, number>([[layout.start, layout.start]]);
  const queue = [layout.start];
  const isGoal = (t: number) =>
    goal === undefined
      ? layout.doors.includes(t) && !blocked.includes(t)
      : t === goal;
  let end: number | undefined;
  for (let i = 0; i < queue.length && end === undefined; i++) {
    for (const n of neighbors(layout, queue[i]!)) {
      if (prev.has(n) || layout.walls.includes(n)) continue;
      if (isGoal(n)) {
        prev.set(n, queue[i]!);
        end = n;
        break;
      }
      if (blocked.includes(n) || layout.doors.includes(n)) continue;
      prev.set(n, queue[i]!);
      queue.push(n);
    }
  }
  assert.ok(end !== undefined, 'route exists');
  const path: number[] = [];
  for (let t = end; t !== layout.start; t = prev.get(t)!) path.unshift(t);
  return path;
}

async function runOf(store: Store, id: string, now = NOW) {
  const raw = await store.get(`room:${roomNumber(now)}:run:${id}`);
  return JSON.parse(raw!) as Run;
}

async function escape(store: Store, player: typeof ada, now = NOW) {
  await getState(store, now, player);
  const run = await runOf(store, player.id, now);
  for (const tile of route(
    run.layout,
    run.traps.map((t) => t.tile)
  )) {
    await move(store, now, player, tile);
  }
}

const plain = (): Layout => ({ ...makeRoom(1, 'gold').layout, coins: [] });
const traps = (...tiles: number[]): Trap[] =>
  tiles.map((tile) => ({ tile, owner: null }));

void test('weekdays map to twists, Monday is dark', () => {
  const monday = roomNumber(Date.UTC(2026, 10, 30, 9));
  assert.equal(twistFor(monday), 'dark');
  assert.equal(twistFor(roomNumber(NOW)), 'gold');
  assert.deepEqual(
    new Set([...Array(7).keys()].map((i) => twistFor(monday + i))),
    new Set(WEEK)
  );
});

void test('every room for a year is fair and solvable', () => {
  for (let room = 1; room <= 365; room++) {
    const { layout, house } = roomOf(room);
    const tiles = house.map((t) => t.tile);
    const fake = layout.twist === 'doors' ? 1 : 0;
    assert.equal(tiles.length, layout.house + fake);
    for (const t of tiles) {
      assert.ok(!layout.walls.includes(t));
      if (!layout.doors.includes(t)) assert.ok(!isProtected(layout, t));
    }
    assert.ok(pathExists(layout, new Set(tiles)), `room ${room} solvable`);
    assert.ok(
      layout.coins.every((c) => !tiles.includes(c) && !isProtected(layout, c))
    );
    assert.ok(layout.coins.length > 0);
  }
});

void test('community traps never seal the room or land on walls', () => {
  const layout = plain();
  const wall = [10, 11, 12, 13, 14].map((tile) => ({ tile, owner: 'x' }));
  const room = buildRoom(layout, [], wall);
  assert.ok(pathExists(layout, new Set(room.map((t) => t.tile))));

  const maze = roomOf(roomNumber(Date.UTC(2026, 11, 2))).layout;
  assert.equal(maze.twist, 'walls');
  assert.ok(maze.walls.length > 0);
  const onWall = buildRoom(maze, [], [{ tile: maze.walls[0]!, owner: 'x' }]);
  assert.equal(onWall.length, 0);
});

void test('three hits end the run and illegal moves change nothing', () => {
  let run = newRun(plain(), traps(26, 28, 22));
  assert.equal(applyMove(run, 0).event.kind, 'illegal');
  for (const steps of [
    [27, 26],
    [27, 28],
    [27, 22],
  ]) {
    for (const tile of steps) run = applyMove(run, tile).run;
  }
  assert.equal(run.lives, 0);
  assert.equal(run.phase, 'done');
  assert.equal(run.escaped, false);
});

void test('gold counts only when you get out', () => {
  const layout = { ...plain(), coins: [27] };
  let run = newRun(layout, traps(26, 28));
  const step = applyMove(run, 27);
  assert.deepEqual(step.event, { kind: 'step', draft: true, coin: true });
  run = step.run;
  assert.equal(toView(run).carried, 1);
  assert.equal(gold(run), 0, 'not out yet');
  for (const tile of [22, 17, 12, 7, 2]) run = applyMove(run, tile).run;
  assert.equal(run.escaped, true);
  assert.equal(gold(run), 1);
});

void test('the dark room only tells you about the tile you stand on', () => {
  const layout = { ...plain(), twist: 'dark' as const };
  let run = newRun(layout, traps(26));
  run = applyMove(run, 27).run;
  run = applyMove(run, 22).run;
  const view = toView(run);
  assert.equal(view.seen.find((s) => s.tile === 27)?.draft, null);
  assert.equal(view.seen.find((s) => s.tile === 22)?.draft, false);
});

void test('two doors: the fake one is a trap and the real one lets you out', () => {
  const room = roomOf(roomNumber(Date.UTC(2026, 11, 3)));
  assert.equal(room.layout.twist, 'doors');
  const fake = room.house.find((t) => room.layout.doors.includes(t.tile));
  assert.ok(fake, 'one door is trapped');
  const run = newRun(room.layout, room.house);
  const toFake = route(room.layout, [], fake.tile);
  let r = run;
  let last = null;
  for (const tile of toFake) {
    const res = applyMove(r, tile);
    r = res.run;
    last = res.event;
    if (res.event.kind === 'hit') break;
  }
  assert.equal(last?.kind, 'hit');
});

void test('crumbling floor breaks behind you and a dead end drops you', () => {
  const layout = { ...plain(), twist: 'collapse' as const };
  let run = newRun(layout, traps(26, 28, 21, 23));
  run = applyMove(run, 27).run;
  run = applyMove(run, 22).run;
  assert.deepEqual(run.collapsed, [27]);
  assert.equal(applyMove(run, 27).event.kind, 'illegal', 'no going back');
  // A dead end in the top-right corner: broken floor and a known trap.
  const pocket: Run = {
    ...newRun(layout, traps(3), [3]),
    pos: 9,
    collapsed: [14, 8],
  };
  const fall = applyMove(pocket, 4);
  assert.equal(fall.event.kind, 'fall');
  assert.equal(fall.run.pos, layout.start);
  assert.deepEqual(fall.run.collapsed, [], 'the floor rebuilds');
  assert.equal(fall.run.lives, layout.lives - 1);
});

void test('the great hall is bigger with five hearts', () => {
  const room = roomOf(roomNumber(Date.UTC(2026, 11, 5)));
  assert.equal(room.layout.twist, 'big');
  assert.equal(tileCount(room.layout), 63);
  assert.equal(room.layout.lives, 5);
  // A trap from a 5 x 7 room keeps its place relative to the entrance.
  assert.equal(
    moveTile(32, { width: 5, height: 7 }, room.layout),
    room.layout.start
  );
  assert.equal(moveTile(0, room.layout, { width: 5, height: 7 }), null);
});

void test('hidden traps are not sent to the player while walking', async () => {
  const store = memoryStore();
  const state = await getState(store, NOW, ada);
  const view = state.run as RunView;
  assert.equal(view.traps, null);
  assert.equal(view.graves.length, 0);
  assert.equal(state.twist, 'gold');
  assert.equal(state.stats.players, 0, 'looking is not playing');
});

void test('past rooms stay playable for a week, without touching the streak', async () => {
  const today = roomNumber(NOW);
  assert.equal(
    playableRoom(NOW, today - 2),
    today - 2,
    'a recent room plays itself'
  );
  assert.equal(
    playableRoom(NOW, today - ARCHIVE_DAYS),
    today,
    'too old: today'
  );
  assert.equal(playableRoom(NOW, today + 1), today, 'no future rooms');
  assert.equal(playableRoom(NOW, null), today, 'no post: today');

  const store = memoryStore();
  const past = today - 2;
  const state = await getState(store, NOW, ada, { room: past });
  assert.equal(state.room, past);
  assert.equal(state.today, today);
  assert.equal(state.archive.length, Math.min(ARCHIVE_DAYS, today));
  assert.equal(state.archive[0]!.room, today);

  // Escape the archive room: it counts there, but not for the streak.
  const run = JSON.parse(
    (await store.get(`room:${past}:run:${ada.id}`))!
  ) as Run;
  const { layout } = run;
  const blocked = run.traps.map((t) => t.tile);
  for (const tile of route(layout, blocked))
    await move(store, NOW, ada, tile, past);
  const after = await getState(store, NOW, ada, { room: past });
  assert.equal(after.run?.phase, 'place');
  assert.equal(after.stats.escaped, 1);
  assert.equal(after.streak, 0, 'archive runs do not build a streak');
});

void test('the pinned comment sums up the day', async () => {
  const store = memoryStore();
  const empty = await roundup(store, NOW);
  assert.match(empty.text, /Gold rush/);
  assert.match(empty.text, /Be the first explorer/);
  await escape(store, ada);
  const after = await roundup(store, NOW);
  assert.match(after.text, /So far: 1 explorer · 1 got out · 0 caught/);
  assert.doesNotMatch(after.text, /Be the first/);
  assert.equal(
    roundupText(9, {
      players: 3,
      escaped: 1,
      died: 2,
      trapper: { name: 'bo', caught: 2 },
      richest: { name: 'cy', gold: 4 },
    }).includes(
      'Deadliest trapper: bo (2 caught)  \nRichest escape: cy (4 gold)'
    ),
    true
  );
});

void test('flair titles grow with the streak', () => {
  assert.equal(flairText(1, 0), 'Explorer · 1 day streak · 0 caught');
  assert.equal(flairText(3, 2), 'Apprentice · 3 day streak · 2 caught');
  assert.equal(flairText(7, 5), 'Trapper · 7 day streak · 5 caught');
  assert.equal(flairText(30, 40), 'Master Trapper · 30 day streak · 40 caught');
});

void test('a moderator reset gives a fresh run in the same room', async () => {
  const store = memoryStore();
  await escape(store, ada);
  assert.equal((await getState(store, NOW, ada)).run?.phase, 'place');
  await resetRun(store, NOW, ada);
  const state = await getState(store, NOW, ada);
  assert.equal(state.run?.phase, 'walk');
  assert.equal(state.run?.moves, 0);
  assert.equal(state.shared, false);
});

void test('escape, set a trap, catch the next player and share once', async () => {
  const store = memoryStore();
  await escape(store, ada);
  let state = await getState(store, NOW, ada);
  assert.equal(state.run?.phase, 'place');
  assert.equal(state.streak, 1);

  const { layout, house } = roomOf(roomNumber(NOW));
  const spot = [...Array(tileCount(layout)).keys()].find(
    (t) => !isProtected(layout, t) && !house.some((h) => h.tile === t)
  )!;
  assert.equal(await place(store, NOW, ada, layout.start), false);
  assert.equal(await place(store, NOW, ada, spot), true);
  assert.equal(await place(store, NOW, ada, spot), false, 'one trap a day');

  await getState(store, NOW, bob);
  const bobRun = await runOf(store, bob.id);
  assert.ok(bobRun.traps.some((t) => t.owner === 'ada' && t.tile === spot));

  const others = bobRun.traps.map((t) => t.tile).filter((t) => t !== spot);
  for (const tile of route(layout, others, spot))
    await move(store, NOW, bob, tile);

  state = await getState(store, NOW, ada);
  assert.deepEqual(
    state.deaths,
    [{ tile: spot, count: 1, names: ['bob'] }],
    'the death map, once out'
  );

  // Someone still walking learns nothing about where others died.
  const cy = { id: 't2_cy', name: 'cy' };
  const walking = await getState(store, NOW, cy);
  assert.equal(walking.run!.graves.length, 0);
  assert.deepEqual(walking.deaths, []);
  assert.deepEqual(
    (await getState(store, NOW, null, { peek: true })).deaths,
    []
  );
  assert.equal(state.totalCaught, 1);
  assert.equal(state.caughtSince, 1, 'told about the catch once');
  assert.equal(
    (await getState(store, NOW, ada)).caughtSince,
    0,
    'and not again'
  );
  assert.deepEqual(state.trappers, [{ name: 'ada', caught: 1 }]);

  const text = (await claimShare(store, NOW, ada))!;
  assert.match(text, /Gold rush.*escaped/);
  // The spoiler-free path: one line per life, one square per step, the door last.
  const ran = await runOf(store, ada.id);
  assert.equal(ran.trail.length, ran.moves);
  assert.equal(ran.trail.at(-1), 'door');
  assert.match(text, /\n1st try: [^\n]*🚪$/);
  assert.equal(await claimShare(store, NOW, ada), null);
});

void test("Sunday's room is built from the week's deadliest traps", async () => {
  const store = memoryStore();
  const sunday = Date.UTC(2026, 11, 6, 12);
  assert.equal(twistFor(roomNumber(sunday)), 'boss');
  // ada sets a trap on Tuesday, and it catches someone.
  await escape(store, ada);
  const { layout, house } = roomOf(roomNumber(NOW));
  const sundayHouse = roomOf(roomNumber(sunday)).house;
  const spot = [...Array(tileCount(layout)).keys()].find(
    (t) =>
      !isProtected(layout, t) &&
      ![...house, ...sundayHouse].some((h) => h.tile === t)
  )!;
  assert.equal(await place(store, NOW, ada, spot), true);
  await store.zIncrBy(`room:${roomNumber(NOW)}:kills`, 'ada', 3);

  await getState(store, sunday, bob);
  const run = await runOf(store, bob.id, sunday);
  assert.ok(
    run.traps.some((t) => t.owner === 'ada'),
    "ada's trap made the cut"
  );
  assert.equal(
    run.traps.length,
    run.layout.house + run.layout.community,
    'the house fills a quiet week'
  );
});

void test('streak grows on consecutive days and resets after a gap', async () => {
  const store = memoryStore();
  await escape(store, ada, NOW);
  await escape(store, ada, NOW + DAY);
  assert.equal((await getState(store, NOW + DAY, ada)).streak, 2);
  assert.equal((await getState(store, NOW + 2 * DAY, ada)).streak, 2);
  assert.equal((await getState(store, NOW + 4 * DAY, ada)).streak, 0);
  await escape(store, ada, NOW + 4 * DAY);
  assert.equal((await getState(store, NOW + 4 * DAY, ada)).streak, 1);
});

void test('lava only catches Hydor, water only Pyr, tar and poison catch both', () => {
  const pool = (kind: Trap['kind']): Trap[] => [{ tile: 27, owner: 'x', kind }];
  const step = (kind: Trap['kind'], element: 'pyr' | 'hydor') =>
    applyMove(newRun(plain(), pool(kind), [], element), 27).event.kind;
  assert.equal(step('lava', 'pyr'), 'wade');
  assert.equal(step('lava', 'hydor'), 'hit');
  assert.equal(step('water', 'hydor'), 'wade');
  assert.equal(step('water', 'pyr'), 'hit');
  for (const kind of ['tar', 'poison'] as const) {
    assert.equal(step(kind, 'pyr'), 'hit');
    assert.equal(step(kind, 'hydor'), 'hit');
  }
  // A grave on a pool you can wade through doesn't block you.
  const grave = newRun(plain(), pool('lava'), [27], 'pyr');
  assert.ok(toView(grave).options.includes(27));
  assert.ok(
    !toView(newRun(plain(), pool('lava'), [27], 'hydor')).options.includes(27)
  );
});

void test('rooms deal lava and water in balance', () => {
  const lava = [15, 16, 17].map((tile) => ({
    tile,
    owner: 'x',
    kind: 'lava' as const,
  }));
  const water = [{ tile: 5, owner: 'y', kind: 'water' as const }];
  const room = buildRoom(plain(), [], [...water, ...lava]);
  const count = (kind: string) => room.filter((t) => t.kind === kind).length;
  assert.equal(count('water'), 1);
  assert.equal(count('lava'), 2, 'never more than one ahead');
});

void test('lava and water cost gold carried out; tar is free', () => {
  const layout = { ...plain(), coins: [27, 22, 17] };
  let run = newRun(layout, []);
  for (const tile of [27, 22, 17, 12, 7, 2]) run = applyMove(run, tile).run;
  assert.equal(gold(run), 3);
  assert.deepEqual(toView(run).pourable, ['tar', 'lava', 'water']);
  assert.equal(placeTrap(run, 15, 'lava').pour, 'lava');

  let poor = newRun(plain(), []);
  for (const tile of [27, 22, 17, 12, 7, 2]) poor = applyMove(poor, tile).run;
  assert.equal(placeTrap(poor, 15, 'water'), poor, 'not enough gold');
  assert.equal(placeTrap(poor, 15).pour, 'tar');
});

void test('a trap may not seal the room', () => {
  let run = newRun(plain(), []);
  for (const tile of [27, 22, 17, 12, 7, 2]) run = applyMove(run, tile).run;
  // A row of pools with one gap left: the gap is the only way through.
  const row = [15, 16, 17, 19].map((tile) => ({ tile, owner: 'x', kind: 'water' as const }));
  const walled = { ...run, traps: row };
  assert.equal(placeTrap(walled, 18), walled, 'the last gap stays open');
  assert.ok(toView(walled).blocked.includes(18));
  assert.equal(placeTrap(walled, 10).placed, 10, 'anywhere else is fine');
});

void test('picking a character sets the element and names you in the comment', async () => {
  const store = memoryStore();
  await getState(store, NOW, ada);
  await setHero(store, NOW, ada, { element: 'hydor', look: 'girl' });
  assert.equal((await runOf(store, ada.id)).element, 'hydor');
  const state = await getState(store, NOW, ada);
  assert.deepEqual(state.hero, { element: 'hydor', look: 'girl' });
  assert.equal(state.run?.element, 'hydor');
  await escape(store, ada);
  await setHero(store, NOW, ada, { element: 'pyr', look: 'boy' });
  assert.equal(
    (await runOf(store, ada.id)).element,
    'hydor',
    'no switching mid-run'
  );
  await place(store, NOW, ada, 15);
  assert.match((await claimShare(store, NOW, ada))!, /as Pyros/);
});

void test('peeking from the feed deals no room', async () => {
  const state = await getState(memoryStore(), NOW, ada, { peek: true });
  assert.equal(state.run, null);
});

void test('logged-out visitors get the room without a run', async () => {
  const state = await getState(memoryStore(), NOW, null);
  assert.equal(state.loggedIn, false);
  assert.equal(state.run, null);
});
