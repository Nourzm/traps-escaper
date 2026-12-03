import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, reddit } from '@devvit/web/server';
import { resetRun } from '../core/daily';
import { createPost } from '../core/post';
import { pinRoundup } from '../core/roundup-post';
import { redditStore as store } from '../core/reddit-store';

export const menu = new Hono();

// Moderators only (devvit.json): replay today's room while testing.
menu.post('/reset-run', async (c) => {
  const id = context.userId;
  const name = await reddit.getCurrentUsername();
  if (!id || !name) {
    return c.json<UiResponse>({ showToast: 'Log in to reset your run.' }, 400);
  }
  await resetRun(store, Date.now(), { id, name });
  return c.json<UiResponse>({
    showToast: 'Your run for today is reset. Open the game to play again.',
  });
});

menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();
    await pinRoundup(post.id);
    return c.json<UiResponse>({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});
