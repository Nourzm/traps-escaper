import { redis } from '@devvit/web/server';
import type { Store } from './store';

export const redditStore: Store = {
  get: async (key) => (await redis.get(key)) ?? undefined,
  set: async (key, value) => {
    await redis.set(key, value);
  },
  hGet: async (key, field) => (await redis.hGet(key, field)) ?? undefined,
  hGetAll: async (key) => (await redis.hGetAll(key)) ?? {},
  hSet: async (key, field, value) => {
    await redis.hSet(key, { [field]: value });
  },
  hSetNX: async (key, field, value) =>
    (await redis.hSetNX(key, field, value)) === 1,
  hIncrBy: (key, field, by) => redis.hIncrBy(key, field, by),
  zIncrBy: async (key, member, by) => {
    await redis.zIncrBy(key, member, by);
  },
  zAdd: async (key, member, score) => {
    await redis.zAdd(key, { member, score });
  },
  zTop: (key, count) =>
    redis.zRange(key, 0, count - 1, { by: 'rank', reverse: true }),
  expire: async (key, seconds) => {
    await redis.expire(key, seconds);
  },
  del: async (key) => {
    await redis.del(key);
  },
  hDel: async (key, field) => {
    await redis.hDel(key, [field]);
  },
};
