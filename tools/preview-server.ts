// Local preview of the built client with the real game rules and an in-memory store.
// Run: npm run build && node --import ./tools/ts-resolve.mjs tools/preview-server.ts
// Open http://localhost:5199/game.html (add ?as=name to play as someone else).
// Before you play, two made-up local players set traps and fall, so the room isn't empty.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { getState, move, place, claimShare, type Player } from '../src/server/core/daily';
import { memoryStore } from '../src/server/core/memory-store';
import { DOOR, START, isProtected, neighbors, houseTraps } from '../src/shared/game';

const store = memoryStore();
const root = join(import.meta.dirname, '..', 'dist', 'client');
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
};

async function seed() {
  const now = Date.now();
  const house = houseTraps(Math.floor(now / 86_400_000) - Math.floor(Date.UTC(2026, 10, 28) / 86_400_000) + 1);
  for (const [i, name] of ['local_alice', 'local_bob'].entries()) {
    const p = { id: `t2_${name}`, name };
    await getState(store, now, p);
    // Walk a safe route using knowledge only a test harness has.
    const raw = await store.get(`room:${(await getState(store, now, p)).room}:run:${p.id}`);
    const traps = (JSON.parse(raw!) as { traps: { tile: number }[] }).traps.map((t) => t.tile);
    const prev = new Map<number, number>([[START, START]]);
    const queue = [START];
    for (let q = 0; q < queue.length; q++)
      for (const n of neighbors(queue[q]!))
        if (!prev.has(n) && !traps.includes(n)) prev.set(n, queue[q]!), queue.push(n);
    const path: number[] = [];
    for (let t = DOOR; t !== START; t = prev.get(t)!) path.unshift(t);
    // Bob trips once on a house trap first so a grave exists.
    if (i === 1) {
      const trap = house.find((t) => neighbors(START).some((n) => neighbors(n).includes(t)));
      const step = trap === undefined ? undefined : neighbors(START).find((n) => neighbors(n).includes(trap));
      if (trap !== undefined && step !== undefined && !traps.includes(step)) {
        await move(store, now, p, step);
        await move(store, now, p, trap);
      }
    }
    for (const t of path) await move(store, now, p, t);
    const spot = [12, 17, 7, 22].find((t) => !isProtected(t) && !house.includes(t))!;
    await place(store, now, p, i === 0 ? spot : spot + 1);
  }
}

const body = async (req: import('node:http').IncomingMessage) => {
  let data = '';
  for await (const chunk of req) data += chunk;
  return JSON.parse(data || '{}') as { tile?: number };
};

await seed();

createServer(async (req, res) => {
  const url = new URL(req.url!, 'http://localhost');
  const referer = new URL(req.headers.referer ?? 'http://localhost/');
  const name = referer.searchParams.get('as') ?? 'you';
  const player: Player = { id: `t2_${name}`, name };
  const json = (data: unknown, status = 200) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  try {
    if (url.pathname === '/debug/route') {
      // Preview only: the safe route for this player, to test the escape screens.
      const { room } = await getState(store, Date.now(), player);
      const raw = await store.get(`room:${room}:run:${player.id}`);
      const traps = (JSON.parse(raw!) as { traps: { tile: number }[] }).traps.map((t) => t.tile);
      const prev = new Map<number, number>([[START, START]]);
      const queue = [START];
      for (let q = 0; q < queue.length; q++)
        for (const n of neighbors(queue[q]!))
          if (!prev.has(n) && !traps.includes(n)) prev.set(n, queue[q]!), queue.push(n);
      const path: number[] = [];
      for (let t = DOOR; t !== START; t = prev.get(t)!) path.unshift(t);
      return json(path);
    }
    if (url.pathname === '/api/state') {
      return json(await getState(store, Date.now(), player, { peek: url.searchParams.get('peek') === '1' }));
    }
    if (url.pathname === '/api/move') {
      const { tile } = await body(req);
      const { event } = await move(store, Date.now(), player, tile!);
      return json({ event, state: await getState(store, Date.now(), player) });
    }
    if (url.pathname === '/api/place') {
      const { tile } = await body(req);
      if (!(await place(store, Date.now(), player, tile!))) return json({ status: 'error', message: "A trap can't go there." }, 400);
      return json(await getState(store, Date.now(), player));
    }
    if (url.pathname === '/api/share') {
      const text = await claimShare(store, Date.now(), player);
      console.log(`[would post comment] ${text}`);
      return json(await getState(store, Date.now(), player));
    }
    const file = join(root, url.pathname === '/' ? 'game.html' : url.pathname);
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch (error) {
    res.writeHead(404);
    res.end(String(error));
  }
}).listen(5199, () => console.log('Preview on http://localhost:5199/game.html'));
