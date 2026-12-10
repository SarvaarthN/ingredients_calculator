import { Redis } from "@upstash/redis";

/**
 * Thin key/value + sorted-set surface, so the app never talks to Upstash directly.
 *
 * When the Upstash env vars are missing we fall back to an in-process map so that
 * `npm run dev` works before a database exists. That fallback is per-process and
 * disappears on restart — it is never used on Vercel, where the vars are set.
 */
export interface Store {
  get<T>(key: string): Promise<T | null>;
  mget<T>(keys: string[]): Promise<(T | null)[]>;
  set<T>(key: string, value: T): Promise<void>;
  setIfAbsent<T>(key: string, value: T): Promise<boolean>;
  del(key: string): Promise<void>;
  zadd(key: string, score: number, member: string): Promise<void>;
  zrem(key: string, member: string): Promise<void>;
  /** Members ordered by score, highest first (at most `limit` of them). */
  zrangeDesc(key: string, limit?: number): Promise<string[]>;
  /** Apply several writes together: all of them land, or none do (one round trip). */
  write(ops: WriteOp[]): Promise<void>;
  /**
   * Increment a counter that disappears `ttlSeconds` after it was first created.
   * Used for rate limiting; returns the new count.
   */
  hit(key: string, ttlSeconds: number): Promise<number>;
}

export type WriteOp =
  | { op: "set"; key: string; value: unknown }
  | { op: "del"; key: string }
  | { op: "zadd"; key: string; score: number; member: string }
  | { op: "zrem"; key: string; member: string };

class UpstashStore implements Store {
  constructor(private redis: Redis) {}

  async get<T>(key: string) {
    return this.redis.get<T>(key);
  }
  async mget<T>(keys: string[]) {
    if (keys.length === 0) return [];
    return this.redis.mget<(T | null)[]>(...keys);
  }
  async set<T>(key: string, value: T) {
    await this.redis.set(key, value as never);
  }
  async setIfAbsent<T>(key: string, value: T) {
    const res = await this.redis.set(key, value as never, { nx: true });
    return res === "OK";
  }
  async del(key: string) {
    await this.redis.del(key);
  }
  async zadd(key: string, score: number, member: string) {
    await this.redis.zadd(key, { score, member });
  }
  async zrem(key: string, member: string) {
    await this.redis.zrem(key, member);
  }
  async zrangeDesc(key: string, limit?: number) {
    const stop = limit && limit > 0 ? limit - 1 : -1;
    return (await this.redis.zrange<string[]>(key, 0, stop, { rev: true })) ?? [];
  }
  async write(ops: WriteOp[]) {
    if (ops.length === 0) return;
    const tx = this.redis.multi();
    for (const o of ops) {
      if (o.op === "set") tx.set(o.key, o.value as never);
      else if (o.op === "del") tx.del(o.key);
      else if (o.op === "zadd") tx.zadd(o.key, { score: o.score, member: o.member });
      else tx.zrem(o.key, o.member);
    }
    await tx.exec();
  }
  async hit(key: string, ttlSeconds: number) {
    // SET NX EX starts the window; INCR keeps its expiry. Both in one atomic request.
    const tx = this.redis.multi();
    tx.set(key, 0, { nx: true, ex: ttlSeconds });
    tx.incr(key);
    const [, count] = await tx.exec<[unknown, number]>();
    return count;
  }
}

type MemoryGlobal = {
  kv: Map<string, unknown>;
  z: Map<string, Map<string, number>>;
  counters: Map<string, { count: number; expires: number }>;
};

const memoryGlobal = globalThis as unknown as { __recipeMemoryStore?: MemoryGlobal };

class MemoryStore implements Store {
  private data: MemoryGlobal;

  constructor() {
    this.data = memoryGlobal.__recipeMemoryStore ??= { kv: new Map(), z: new Map(), counters: new Map() };
    this.data.counters ??= new Map();
  }

  async get<T>(key: string) {
    return (this.data.kv.get(key) as T) ?? null;
  }
  async mget<T>(keys: string[]) {
    return keys.map((k) => (this.data.kv.get(k) as T) ?? null);
  }
  async set<T>(key: string, value: T) {
    this.data.kv.set(key, value);
  }
  async setIfAbsent<T>(key: string, value: T) {
    if (this.data.kv.has(key)) return false;
    this.data.kv.set(key, value);
    return true;
  }
  async del(key: string) {
    this.data.kv.delete(key);
  }
  async zadd(key: string, score: number, member: string) {
    const set = this.data.z.get(key) ?? new Map<string, number>();
    set.set(member, score);
    this.data.z.set(key, set);
  }
  async zrem(key: string, member: string) {
    this.data.z.get(key)?.delete(member);
  }
  async zrangeDesc(key: string, limit?: number) {
    const set = this.data.z.get(key);
    if (!set) return [];
    const ordered = [...set.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
    return limit && limit > 0 ? ordered.slice(0, limit) : ordered;
  }
  async write(ops: WriteOp[]) {
    for (const o of ops) {
      if (o.op === "set") await this.set(o.key, o.value);
      else if (o.op === "del") await this.del(o.key);
      else if (o.op === "zadd") await this.zadd(o.key, o.score, o.member);
      else await this.zrem(o.key, o.member);
    }
  }
  async hit(key: string, ttlSeconds: number) {
    const now = Date.now();
    const current = this.data.counters.get(key);
    if (!current || current.expires <= now) {
      this.data.counters.set(key, { count: 1, expires: now + ttlSeconds * 1000 });
      return 1;
    }
    current.count += 1;
    return current.count;
  }
}

let store: Store | undefined;
let warned = false;

export function db(): Store {
  if (store) return store;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    store = new UpstashStore(new Redis({ url, token }));
  } else {
    if (!warned) {
      warned = true;
      console.warn(
        "[db] UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set — using an in-memory store. " +
          "Data will not persist. Set them in .env.local (see .env.example).",
      );
    }
    store = new MemoryStore();
  }
  return store;
}

export const isPersistent = () =>
  Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

// ── key layout ──────────────────────────────────────────────────────────────
export const keys = {
  userByEmail: (email: string) => `u:email:${email.trim().toLowerCase()}`,
  user: (id: string) => `u:${id}`,
  userRecipes: (id: string) => `u:${id}:recipes`,
  recipe: (id: string) => `r:${id}`,
  /** Sorted set of every public recipe id, scored by updatedAt. */
  publicRecipes: () => "r:public",
  rateLimit: (bucket: string, id: string) => `rl:${bucket}:${id}`,
  /** A recipe's words in one language ("en" / "de"), made by Gemini. */
  translation: (recipeId: string, locale: string) => `tr:${recipeId}:${locale}`,
  /** Short-lived marker so two visitors do not translate the same recipe at once. */
  translationLock: (recipeId: string) => `trlock:${recipeId}`,
};
