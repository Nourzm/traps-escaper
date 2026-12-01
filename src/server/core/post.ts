import { reddit } from '@devvit/web/server';
import { TWISTS } from '../../shared/game';
import { roomNumber, twistFor } from './daily';

export const createPost = async () => {
  const room = roomNumber(Date.now());
  const { day, name } = TWISTS[twistFor(room)];
  return await reddit.submitCustomPost({
    title: `Leave a Trap #${room}, ${day}: ${name}. Can you get out alive?`,
  });
};
