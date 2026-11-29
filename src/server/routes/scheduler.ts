import { Hono } from 'hono';
import type { TaskResponse } from '@devvit/web/server';
import { createPost } from '../core/post';

export const scheduled = new Hono();

scheduled.post('/daily-room', async (c) => {
  try {
    const post = await createPost();
    console.log(`Opened today's room: ${post.id}`);
    return c.json<TaskResponse>({ status: 'ok' });
  } catch (error) {
    console.error(`Could not open today's room: ${error}`);
    return c.json<TaskResponse>({ status: 'error' }, 500);
  }
});
