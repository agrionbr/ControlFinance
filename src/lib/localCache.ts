import { get, set, del, createStore } from "idb-keyval";

// Dedicated IndexedDB store for the Control app
const store = createStore("control-cache", "kv");

const memCache = new Map<string, unknown>();

const fullKey = (uid: string, k: string) => `${uid}:${k}`;

/** Synchronous read from in-memory mirror (warmed at app startup / on first write). */
export function cacheGetSync<T>(uid: string | undefined, k: string): T | null {
  if (!uid) return null;
  const v = memCache.get(fullKey(uid, k));
  return (v as T) ?? null;
}

/** Async read from IndexedDB (also primes in-memory mirror). */
export async function cacheGet<T>(uid: string | undefined, k: string): Promise<T | null> {
  if (!uid) return null;
  const key = fullKey(uid, k);
  try {
    const v = await get<T>(key, store);
    if (v !== undefined) memCache.set(key, v);
    return v ?? null;
  } catch {
    return null;
  }
}

export function cacheSet(uid: string | undefined, k: string, v: unknown) {
  if (!uid) return;
  const key = fullKey(uid, k);
  memCache.set(key, v);
  void set(key, v, store).catch(() => {});
}

export async function cacheClear(uid: string) {
  const keys = ["tx", "cat", "fe", "sv", "profile"];
  for (const k of keys) {
    memCache.delete(fullKey(uid, k));
    try { await del(fullKey(uid, k), store); } catch {}
  }
}

/** Warm in-memory mirror from IndexedDB for fast synchronous initial render. */
export async function warmCache(uid: string) {
  const keys = ["tx", "cat", "fe", "sv", "profile"];
  await Promise.all(
    keys.map(async (k) => {
      try {
        const v = await get(fullKey(uid, k), store);
        if (v !== undefined) memCache.set(fullKey(uid, k), v);
      } catch {}
    })
  );
}
