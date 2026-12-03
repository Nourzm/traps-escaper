import { reddit } from '@devvit/web/server';
import { TWISTS } from '../../shared/game';
import { roomNumber, savePost, twistFor } from './daily';
import { redditStore } from './reddit-store';

/**
 * Posts today's room, remembers it as that room's post (for the archive and
 * "Today's room"), and pins it at the top of the subreddit. The top slot holds
 * one post, so yesterday's room steps aside on its own.
 */
export const createPost = async () => {
  const room = roomNumber(Date.now());
  const { day, name } = TWISTS[twistFor(room)];
  const post = await reddit.submitCustomPost({
    title: `Leave a Trap #${room}, ${day}: ${name}. Can you get out alive?`,
  });
  await savePost(
    redditStore,
    room,
    `https://www.reddit.com${post.permalink}`,
    post.id
  );
  try {
    await post.sticky(1);
  } catch (error) {
    console.warn(`Could not pin today's room: ${error}`);
  }
  return post;
};
