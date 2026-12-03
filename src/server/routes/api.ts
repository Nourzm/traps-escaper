import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type { DailyState, ErrorResponse, MoveResponse } from '../../shared/api';
import { ELEMENTS, type Hero, type TrapKind } from '../../shared/game';
import {
  claimShare,
  flairText,
  getState,
  move,
  place,
  playableRoom,
  roomNumber,
  roomOfPost,
  savePost,
  setHero,
  type Player,
} from '../core/daily';
import { redditStore as store } from '../core/reddit-store';
import { refreshRoundup } from '../core/roundup-post';

export const api = new Hono();

async function currentPlayer(): Promise<Player | null> {
  const id = context.userId;
  if (!id) return null;
  const name = await reddit.getCurrentUsername();
  return name ? { id, name } : null;
}

type PostId = Parameters<typeof reddit.getPostById>[0];
const isPostId = (s: string): s is PostId => s.startsWith('t3_');

/**
 * The room this post plays: its own day's while it is in the archive, else
 * today's. Posts made before rooms were recorded are dated by when they were made.
 */
async function postRoom(): Promise<number> {
  const now = Date.now();
  const { postId } = context;
  if (!postId || !isPostId(postId)) return roomNumber(now);
  let room = await roomOfPost(store, postId);
  if (room === null) {
    try {
      const post = await reddit.getPostById(postId);
      room = roomNumber(post.createdAt.getTime());
      await savePost(
        store,
        room,
        `https://www.reddit.com${post.permalink}`,
        postId
      );
    } catch (error) {
      console.warn(`Could not date post ${postId}: ${error}`);
      return roomNumber(now);
    }
  }
  return playableRoom(now, room);
}

async function stateFor(
  player: Player | null,
  peek = false
): Promise<DailyState> {
  const state = await getState(store, Date.now(), player, {
    peek,
    room: await postRoom(),
  });
  const names = new Set<string>();
  // Faces on the three deadliest tiles of the death map.
  state.deaths.slice(0, 3).forEach((d) => d.names[0] && names.add(d.names[0]));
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
  // Peek: reading for the flair must not use up the "your traps caught" notice.
  const state = await getState(store, Date.now(), player, { peek: true });
  try {
    await reddit.setUserFlair({
      subredditName,
      username: player.name,
      text: flairText(state.streak, state.totalCaught),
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

const readKind = async (body: Promise<unknown>): Promise<TrapKind> => {
  const data = (await body) as { kind?: unknown };
  return data.kind === 'lava' || data.kind === 'water' ? data.kind : 'tar';
};

const readHero = async (body: Promise<unknown>): Promise<Hero | null> => {
  const data = (await body) as { element?: unknown; look?: unknown };
  const element = ELEMENTS.find((e) => e === data.element);
  const look = data.look === 'girl' || data.look === 'boy' ? data.look : null;
  return element && look ? { element, look } : null;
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
  const { event, finished } = await move(
    store,
    Date.now(),
    player,
    tile,
    await postRoom()
  );
  if (finished) {
    await updateFlair(player);
    await refreshRoundup(context.postId);
  }
  return c.json<MoveResponse>({ event, state: await stateFor(player) });
});

api.post('/place', async (c) => {
  const player = await currentPlayer();
  if (!player) return c.json(fail('Log in to play the daily room.'), 401);
  const body = c.req.json();
  const tile = await readTile(body);
  const kind = await readKind(body);
  if (
    tile === null ||
    !(await place(store, Date.now(), player, tile, kind, await postRoom()))
  ) {
    return c.json(fail("A trap can't go there."), 400);
  }
  return c.json<DailyState>(await stateFor(player));
});

api.post('/hero', async (c) => {
  const player = await currentPlayer();
  if (!player) return c.json(fail('Log in to pick your character.'), 401);
  const hero = await readHero(c.req.json());
  if (!hero) return c.json(fail('Pick an element and a look.'), 400);
  await setHero(store, Date.now(), player, hero);
  return c.json<DailyState>(await stateFor(player));
});

// Only reached from an explicit button that shows the exact comment first.
api.post('/share', async (c) => {
  const player = await currentPlayer();
  const { postId } = context;
  if (!player || !postId) return c.json(fail('Log in to comment.'), 401);
  const text = await claimShare(store, Date.now(), player, await postRoom());
  if (!text) return c.json(fail('Nothing new to share.'), 400);
  await reddit.submitComment({ id: postId, text, runAs: 'USER' });
  return c.json<DailyState>(await stateFor(player));
});
