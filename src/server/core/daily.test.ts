import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMove,
  buildRoom,
  houseTraps,
  isProtected,
  neighbors,
  newRun,
  pathExists,
  DOOR,
  START,
  HOUSE_TRAPS,
  type Run,
  type RunView,
} from '../../shared/game';
import { claimShare, getState, move, place, roomNumber } from './daily';
import { memoryStore } from './memory-store';
import type { Store } from './store';

const NOW = Date.UTC(2026, 11, 1, 12);
const DAY = 86_400_000;
const ada = { id: 't2_ada', name: 'ada' };
const bob = { id: 't2_bob', name: 'bob' };

/** Shortest route from the entrance to the door that avoids the given tiles. */
function route(blocked: number[]): number[] {
  const prev = new Map<number, number>([[START, START]]);
  const queue = [START];
  for (let i = 0; i < queue.length; i++) {
    for (const n of neighbors(queue[i]!)) {
      if (!prev.has(n) && !blocked.includes(n)) {
        prev.set(n, queue[i]!);
        queue.push(n);
      }
    }
  }
  const path: number[] = [];
  for (let t = DOOR; t !== START; t = prev.get(t)!) path.unshift(t);
  return path;
}

async function trapsOf(store: Store, id: string, now = NOW) {
  const raw = await store.get(`room:${roomNumber(now)}:run:${id}`);
  return (JSON.parse(raw!) as Run).traps;
}

async function escape(store: Store, player: typeof ada, now = NOW) {
  await getState(store, now, player);
  const traps = await trapsOf(store, player.id, now);
  for (const tile of route(traps.map((t) => t.tile))) {
    await move(store, now, player, tile);
  }
}

void test('every room for a year is fair and solvable', () => {
  for (let room = 1; room <= 365; room++) {
    const tiles = houseTraps(room);
    assert.equal(tiles.length, HOUSE_TRAPS);
    assert.ok(tiles.every((t) => !isProtected(t)));
    assert.ok(pathExists(new Set(tiles)));
  }
});

void test('community traps never seal the room', () => {
  const wall = [10, 11, 12, 13, 14].map((tile) => ({ tile, owner: 'x' }));
  const room = buildRoom([], wall);
  assert.ok(pathExists(new Set(room.map((t) => t.tile))));
});

void test('three hits end the run and illegal moves change nothing', () => {
  const traps = [26, 28, 22].map((tile) => ({ tile, owner: null }));
  let run = newRun(traps);
  assert.equal(applyMove(run, 0).event.kind, 'illegal');
  // Walk up to the row beside each trap and step in.
  for (const steps of [[27, 26], [27, 28], [27, 22]]) {
    for (const tile of steps) run = applyMove(run, tile).run;
  }
  assert.equal(run.lives, 0);
  assert.equal(run.phase, 'done');
  assert.equal(run.escaped, false);
});

void test('hidden traps are not sent to the player while walking', async () => {
  const store = memoryStore();
  const state = await getState(store, NOW, ada);
  const view = state.run as RunView;
  assert.equal(view.traps, null);
  assert.equal(view.graves.length, 0);
  assert.equal(state.stats.players, 0, 'looking is not playing');
});

void test('escape, set a trap, catch the next player and share once', async () => {
  const store = memoryStore();
  await escape(store, ada);
  let state = await getState(store, NOW, ada);
  assert.equal(state.run?.phase, 'place');
  assert.equal(state.streak, 1);

  const house = houseTraps(roomNumber(NOW));
  const spot = [...Array(35).keys()].find(
    (t) => !isProtected(t) && !house.includes(t)
  )!;
  assert.equal(await place(store, NOW, ada, START), false);
  assert.equal(await place(store, NOW, ada, spot), true);
  assert.equal(await place(store, NOW, ada, spot), false, 'one trap a day');

  await getState(store, NOW, bob);
  const traps = await trapsOf(store, bob.id);
  assert.ok(traps.some((t) => t.owner === 'ada' && t.tile === spot));

  // Walk bob straight onto ada's trap along a route clear of other traps.
  const others = traps.map((t) => t.tile).filter((t) => t !== spot);
  const queue: number[][] = [[START]];
  const visited = new Set([START]);
  let path: number[] | undefined;
  while (queue.length && !path) {
    const current = queue.shift()!;
    for (const n of neighbors(current.at(-1)!)) {
      if (n === spot) path = [...current.slice(1), n];
      else if (!visited.has(n) && !others.includes(n) && n !== DOOR) {
        visited.add(n);
        queue.push([...current, n]);
      }
    }
  }
  assert.ok(path, 'trap is reachable');
  for (const tile of path) await move(store, NOW, bob, tile);

  state = await getState(store, NOW, ada);
  assert.equal(state.fallen[spot], 'bob');
  assert.equal(state.totalCaught, 1);
  assert.deepEqual(state.trappers, [{ name: 'ada', caught: 1 }]);

  assert.match((await claimShare(store, NOW, ada))!, /escaped/);
  assert.equal(await claimShare(store, NOW, ada), null);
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

void test('peeking from the feed deals no room', async () => {
  const state = await getState(memoryStore(), NOW, ada, { peek: true });
  assert.equal(state.run, null);
});

void test('logged-out visitors get the room without a run', async () => {
  const state = await getState(memoryStore(), NOW, null);
  assert.equal(state.loggedIn, false);
  assert.equal(state.run, null);
});
