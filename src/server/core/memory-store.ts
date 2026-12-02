import type { Store } from './store';

/** In-memory Store for tests. */
export function memoryStore(): Store {
  const strings = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const sets = new Map<string, Map<string, number>>();
  const hash = (key: string) => {
    if (!hashes.has(key)) hashes.set(key, new Map());
    return hashes.get(key)!;
  };
  const zset = (key: string) => {
    if (!sets.has(key)) sets.set(key, new Map());
    return sets.get(key)!;
  };
  return {
    get: async (key) => strings.get(key),
    set: async (key, value) => void strings.set(key, value),
    hGet: async (key, field) => hash(key).get(field),
    hGetAll: async (key) => Object.fromEntries(hash(key)),
    hSet: async (key, field, value) => void hash(key).set(field, value),
    hSetNX: async (key, field, value) => {
      if (hash(key).has(field)) return false;
      hash(key).set(field, value);
      return true;
    },
    hIncrBy: async (key, field, by) => {
      const next = Number(hash(key).get(field) ?? 0) + by;
      hash(key).set(field, String(next));
      return next;
    },
    zIncrBy: async (key, member, by) =>
      void zset(key).set(member, (zset(key).get(member) ?? 0) + by),
    zAdd: async (key, member, score) => void zset(key).set(member, score),
    zTop: async (key, count) =>
      [...zset(key)]
        .sort((a, b) => b[1] - a[1])
        .slice(0, count)
        .map(([member, score]) => ({ member, score })),
    expire: async () => {},
    del: async (key) => {
      strings.delete(key);
      hashes.delete(key);
      sets.delete(key);
    },
    hDel: async (key, field) => void hash(key).delete(field),
  };
}
