import { reddit, redis } from '@devvit/web/server';
import { roomNumber, roundup } from './daily';
import { redditStore } from './reddit-store';

type CommentId = Parameters<typeof reddit.getCommentById>[0];
type PostId = Parameters<typeof reddit.getPostById>[0];

const isCommentId = (s: string): s is CommentId => s.startsWith('t1_');
const isPostId = (s: string): s is PostId => s.startsWith('t3_');

/** Where a post's pinned comment is kept: "room|commentId". */
const key = (postId: string) => `post:${postId}:roundup`;
const editedKey = (postId: string) => `post:${postId}:roundup-at`;
/** Edits at most once a minute, however many people finish. */
const EDIT_EVERY_MS = 60_000;
const KEEP_SECONDS = 14 * 24 * 60 * 60;

/** Posts the game's own comment on a day's post and pins it to the top. */
export async function pinRoundup(postId: string): Promise<void> {
  if (!isPostId(postId)) return;
  try {
    const { room, text } = await roundup(redditStore, Date.now());
    const comment = await reddit.submitComment({ id: postId, text });
    await comment.distinguish(true);
    await redis.set(key(postId), `${room}|${comment.id}`);
    await redis.expire(key(postId), KEEP_SECONDS);
  } catch (error) {
    console.warn(`Could not pin the day's comment: ${error}`);
  }
}

/**
 * Refreshes the pinned comment after someone finishes. A post made before
 * this feature gets its comment the first time, but only if it is today's post.
 */
export async function refreshRoundup(
  postId: string | undefined
): Promise<void> {
  if (!postId || !isPostId(postId)) return;
  try {
    const now = Date.now();
    const last = Number((await redis.get(editedKey(postId))) ?? 0);
    if (now - last < EDIT_EVERY_MS) return;
    await redis.set(editedKey(postId), String(now));
    await redis.expire(editedKey(postId), KEEP_SECONDS);

    const saved = await redis.get(key(postId));
    if (!saved) {
      const post = await reddit.getPostById(postId);
      if (roomNumber(post.createdAt.getTime()) === roomNumber(now))
        await pinRoundup(postId);
      return;
    }
    const [, commentId] = saved.split('|');
    if (!commentId || !isCommentId(commentId)) return;
    // Every game post plays today's room, so its pinned comment always shows
    // today's numbers too: a post pinned for the whole judging week stays current.
    const { room, text } = await roundup(redditStore, now);
    const comment = await reddit.getCommentById(commentId);
    await comment.edit({ text });
    await redis.set(key(postId), `${room}|${commentId}`);
    await redis.expire(key(postId), KEEP_SECONDS);
  } catch (error) {
    console.warn(`Could not update the day's comment: ${error}`);
  }
}
