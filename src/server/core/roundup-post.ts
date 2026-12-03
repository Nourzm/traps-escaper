import { reddit, redis } from '@devvit/web/server';
import { playableRoom, roomOfPost, roundup } from './daily';
import { redditStore } from './reddit-store';

type CommentId = Parameters<typeof reddit.getCommentById>[0];
type PostId = Parameters<typeof reddit.getPostById>[0];

const isCommentId = (s: string): s is CommentId => s.startsWith('t1_');
const isPostId = (s: string): s is PostId => s.startsWith('t3_');

/** Where a post's pinned comment is kept. */
const key = (postId: string) => `post:${postId}:roundup`;
const editedKey = (postId: string) => `post:${postId}:roundup-at`;
/** Edits at most once a minute, however many people finish. */
const EDIT_EVERY_MS = 60_000;
const KEEP_SECONDS = 14 * 24 * 60 * 60;

/** The room a post plays: its own day's (saved when it was made or first opened). */
async function roomOf(postId: string, now: number): Promise<number> {
  return playableRoom(now, await roomOfPost(redditStore, postId));
}

/** Posts the game's own comment on a day's post and pins it to the top. */
export async function pinRoundup(postId: string): Promise<void> {
  if (!isPostId(postId)) return;
  try {
    const now = Date.now();
    const { text } = await roundup(redditStore, now, await roomOf(postId, now));
    const comment = await reddit.submitComment({ id: postId, text });
    await comment.distinguish(true);
    await redis.set(key(postId), comment.id);
    await redis.expire(key(postId), KEEP_SECONDS);
  } catch (error) {
    console.warn(`Could not pin the day's comment: ${error}`);
  }
}

/**
 * Refreshes a post's pinned comment with its own room's numbers after someone
 * finishes there. A post made before this feature gets its comment then, as
 * long as its room is still in the archive.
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

    // Older saves were "room|commentId"; the id is always the last part.
    const commentId = (await redis.get(key(postId)))?.split('|').pop();
    if (!commentId || !isCommentId(commentId)) {
      const room = await roomOfPost(redditStore, postId);
      if (room !== null && playableRoom(now, room) === room)
        await pinRoundup(postId);
      return;
    }
    const { text } = await roundup(redditStore, now, await roomOf(postId, now));
    const comment = await reddit.getCommentById(commentId);
    await comment.edit({ text });
  } catch (error) {
    console.warn(`Could not update the day's comment: ${error}`);
  }
}
