// Local preview of the built client with the real game rules and an in-memory store.
// Run: npm run build && node --import ./tools/ts-resolve.mjs tools/preview-server.ts
// Open http://localhost:5199/game.html
//   ?as=name  play as someone else
//   ?day=N    play the room N days from today (to try each weekday's twist)
// Before you play, two made-up local players set traps and fall, so the room isn't empty.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import {
  getState,
  move,
  place,
  claimShare,
  playableRoom,
  roomNumber,
  savePost,
  setHero,
  type Player,
} from '../src/server/core/daily';
import { memoryStore } from '../src/server/core/memory-store';
import type { Store } from '../src/server/core/store';
import { isProtected, neighbors, tileCount, type Run } from '../src/shared/game';

const store = memoryStore();
const root = join(import.meta.dirname, '..', 'dist', 'client');
const DAY = 86_400_000;
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

/** Preview only: the safe route through a player's room. */
async function safeRoute(s: Store, now: number, p: Player): Promise<number[]> {
  const { room } = await getState(s, now, p);
  const run = JSON.parse((await s.get(`room:${room}:run:${p.id}`))!) as Run;
  const { layout } = run;
  const bad = new Set([...run.traps.map((t) => t.tile), ...layout.walls]);
  const prev = new Map<number, number>([[layout.start, layout.start]]);
  const queue = [layout.start];
  let end: number | undefined;
  for (let q = 0; q < queue.length && end === undefined; q++)
    for (const n of neighbors(layout, queue[q]!))
      if (!prev.has(n) && !bad.has(n)) {
        prev.set(n, queue[q]!);
        if (layout.doors.includes(n)) {
          end = n;
          break;
        }
        queue.push(n);
      }
  const path: number[] = [];
  for (let t = end!; t !== layout.start; t = prev.get(t)!) path.unshift(t);
  return path;
}

const seeded = new Set<number>();
async function seed(now: number) {
  const day = Math.floor(now / DAY);
  if (seeded.has(day)) return;
  seeded.add(day);
  // Pretend posts for the last week, so the archive has links.
  for (let i = 0; i < 7; i++) {
    const r = roomNumber(now) - i;
    if (r >= 1) await savePost(store, r, `/game.html?room=${r}`, `t3_preview${r}`);
  }
  for (const [i, name] of ['local_alice', 'local_bob'].entries()) {
    const p = { id: `t2_${name}`, name };
    const path = await safeRoute(store, now, p);
    // Bob trips once first so a grave exists.
    if (i === 1) {
      const raw = await store.get(`room:${(await getState(store, now, p)).room}:run:${p.id}`);
      const run = JSON.parse(raw!) as Run;
      const step = neighbors(run.layout, run.layout.start).find((n) =>
        run.traps.some((t) => neighbors(run.layout, n).includes(t.tile) && !run.layout.doors.includes(t.tile))
      );
      const trap = step === undefined ? undefined : run.traps.find((t) => neighbors(run.layout, step).includes(t.tile));
      if (step !== undefined && trap) {
        await move(store, now, p, step);
        await move(store, now, p, trap.tile);
      }
    }
    for (const t of path) await move(store, now, p, t);
    const raw = await store.get(`room:${(await getState(store, now, p)).room}:run:${p.id}`);
    const run = JSON.parse(raw!) as Run;
    const spots = [...Array(tileCount(run.layout)).keys()].filter(
      (t) => !isProtected(run.layout, t) && !run.layout.walls.includes(t) && !run.traps.some((x) => x.tile === t)
    );
    // Preview only: hand them enough gold to pour an elemental pool.
    await store.set(
      `room:${(await getState(store, now, p)).room}:run:${p.id}`,
      JSON.stringify({ ...run, coins: [0, 1, 2] })
    );
    await place(store, now, p, spots[Math.floor(spots.length / 2) + i]!, i === 0 ? 'lava' : 'water');
  }
}

const body = async (req: import('node:http').IncomingMessage) => {
  let data = '';
  for await (const chunk of req) data += chunk;
  return JSON.parse(data || '{}') as { tile?: number; kind?: 'tar' | 'lava' | 'water'; element?: 'pyr' | 'hydor'; look?: 'girl' | 'boy' };
};

createServer(async (req, res) => {
  const url = new URL(req.url!, 'http://localhost');
  const referer = new URL(req.headers.referer ?? 'http://localhost/');
  const params = url.pathname.startsWith('/api') || url.pathname.startsWith('/debug') ? referer.searchParams : url.searchParams;
  const name = params.get('as') ?? 'you';
  const now = Date.now() + Number(params.get('day') ?? 0) * DAY;
  const player: Player = { id: `t2_${name}`, name };
  // ?room=N plays a past day's room, as its own post would.
  const room = playableRoom(now, Number(params.get('room')) || null);
  const json = (data: unknown, status = 200) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  try {
    await seed(now);
    if (url.pathname === '/debug/route') return json(await safeRoute(store, now, player));
    if (url.pathname === '/debug/traps') {
      const { room } = await getState(store, now, player);
      return json((JSON.parse((await store.get(`room:${room}:run:${player.id}`))!) as Run).traps);
    }
    if (url.pathname === '/api/state') {
      return json(await getState(store, now, player, { peek: url.searchParams.get('peek') === '1', room }));
    }
    if (url.pathname === '/api/move') {
      const { tile } = await body(req);
      const { event } = await move(store, now, player, tile!, room);
      return json({ event, state: await getState(store, now, player, { room }) });
    }
    if (url.pathname === '/api/place') {
      const { tile, kind } = await body(req);
      if (!(await place(store, now, player, tile!, kind, room))) return json({ status: 'error', message: "A trap can't go there." }, 400);
      return json(await getState(store, now, player, { room }));
    }
    if (url.pathname === '/api/hero') {
      const { element, look } = await body(req);
      await setHero(store, now, player, { element: element ?? 'pyr', look: look ?? 'girl' });
      return json(await getState(store, now, player));
    }
    if (url.pathname === '/api/share') {
      const text = await claimShare(store, now, player, room);
      console.log(`[would post comment] ${text}`);
      return json(await getState(store, now, player));
    }
    // Outside Reddit nothing answers the feed card's "open the game" request,
    // so in the preview a tap on its button just opens the game page instead.
    if (url.pathname === '/__preview-splash.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(
        `document.addEventListener('click', (e) => {
          if (!(e.target instanceof Element) || !e.target.closest('button')) return;
          e.stopPropagation();
          location.href = '/game.html' + location.search;
        }, true);`
      );
      return;
    }
    const file = join(root, url.pathname === '/' ? 'game.html' : url.pathname);
    if (url.pathname === '/splash.html') {
      const html = (await readFile(file, 'utf8')).replace(
        '</body>',
        '<script src="/__preview-splash.js"></script></body>'
      );
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(html);
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch (error) {
    res.writeHead(404);
    res.end(String(error));
  }
}).listen(5199, () => console.log('Preview on http://localhost:5199/game.html'));
