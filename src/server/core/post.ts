import { reddit } from '@devvit/web/server';
import { roomNumber } from './daily';

export const createPost = async () => {
  const room = roomNumber(Date.now());
  return await reddit.submitCustomPost({
    title: `Leave a Trap, Room #${room}: can you get out alive?`,
  });
};
