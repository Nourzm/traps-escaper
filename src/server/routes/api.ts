import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type {
  DailyState,
  ErrorResponse,
  MoveResponse,
} from '../../shared/api';
import { claimShare, getState, move, place, type Player } from '../core/daily';
import { redditStore as store } from '../core/reddit-store';

export const api = new Hono();

async function currentPlayer(): Promise<Player | null> {
  const id = context.userId;
  if (!id) return null;
  const name = await reddit.getCurrentUsername();
  return name ? { id, name } : null;
}

async function stateFor(
  player: Player | null,
  peek = false
): Promise<DailyState> {
  const state = await getState(store, Date.now(), player, { peek });
  const names = new Set<string>(
    state.run?.graves.flatMap((g) => state.fallen[g.tile] ?? [])
  );
  state.run?.traps?.forEach((t) => t.owner && names.add(t.owner));
  if (player) names.add(player.name);
  await Promise.all(
    [...names].map(async (name) => {
      try {
        const url = await reddit.getSnoovatarUrl(name);
        if (url) state.avatars[name] = url;
      } catch (error) {
        console.warn(`No snoovatar for ${name}: ${error}`);
      }
    })
  );
  return state;
}

/** Shows streak and catches next to the player's name in this community. */
async function updateFlair(player: Player) {
  const { subredditName } = context;
  if (!subredditName) return;
  const state = await getState(store, Date.now(), player);
  try {
    await reddit.setUserFlair({
      subredditName,
      username: player.name,
      text: `🔥 ${state.streak} day streak · 🪤 ${state.totalCaught} caught`,
    });
  } catch (error) {
    console.warn(`Could not set flair: ${error}`);
  }
}

const readTile = async (body: Promise<unknown>) => {
  const data = (await body) as { tile?: unknown };
  return typeof data.tile === 'number' && Number.isInteger(data.tile)
    ? data.tile
    : null;
};

const fail = (message: string): ErrorResponse => ({ status: 'error', message });

api.get('/state', async (c) => {
  const peek = c.req.query('peek') === '1';
  return c.json(await stateFor(await currentPlayer(), peek));
});

api.post('/move', async (c) => {
  const player = await currentPlayer();
  if (!player) return c.json(fail('Log in to play the daily room.'), 401);
  const tile = await readTile(c.req.json());
  if (tile === null) return c.json(fail('Bad tile.'), 400);
  const { event, finished } = await move(store, Date.now(), player, tile);
  if (finished) await updateFlair(player);
  return c.json<MoveResponse>({ event, state: await stateFor(player) });
});

api.post('/place', async (c) => {
  const player = await currentPlayer();
  if (!player) return c.json(fail('Log in to play the daily room.'), 401);
  const tile = await readTile(c.req.json());
  if (tile === null || !(await place(store, Date.now(), player, tile))) {
    return c.json(fail("A trap can't go there."), 400);
  }
  return c.json<DailyState>(await stateFor(player));
});

// Only reached from an explicit button that shows the exact comment first.
api.post('/share', async (c) => {
  const player = await currentPlayer();
  const { postId } = context;
  if (!player || !postId) return c.json(fail('Log in to comment.'), 401);
  const text = await claimShare(store, Date.now(), player);
  if (!text) return c.json(fail('Nothing new to share.'), 400);
  await reddit.submitComment({ id: postId, text, runAs: 'USER' });
  return c.json<DailyState>(await stateFor(player));
});
