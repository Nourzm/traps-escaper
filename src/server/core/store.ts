// The slice of Redis the game needs, so the rules can be tested in memory.
export type Store = {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<void>;
  hGet(key: string, field: string): Promise<string | undefined>;
  hGetAll(key: string): Promise<Record<string, string>>;
  hSet(key: string, field: string, value: string): Promise<void>;
  /** Sets the field only if absent; true when it was set. */
  hSetNX(key: string, field: string, value: string): Promise<boolean>;
  hIncrBy(key: string, field: string, by: number): Promise<number>;
  zIncrBy(key: string, member: string, by: number): Promise<void>;
  zAdd(key: string, member: string, score: number): Promise<void>;
  /** Highest scores first. */
  zTop(
    key: string,
    count: number
  ): Promise<{ member: string; score: number }[]>;
  expire(key: string, seconds: number): Promise<void>;
  del(key: string): Promise<void>;
  hDel(key: string, field: string): Promise<void>;
};
