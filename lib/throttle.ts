import "server-only";

/**
 * Counts failed logins per key (the visitor's IP, and separately the email tried) and blocks a key for a while
 * after too many. Kept in memory, so each server instance counts on its own: it slows password guessing,
 * and a Vercel Firewall rate-limit rule (see README) stops it across instances. Supabase Auth also limits sign-ins.
 */
const LIMIT = 5;
const WINDOW_MS = 15 * 60_000;
const failures = new Map<string, { count: number; until: number }>();

function sweep(now: number) {
  if (failures.size < 5_000) return;
  for (const [k, v] of failures) if (v.until < now) failures.delete(k);
}

/** Minutes left on the longest block among the keys, or 0 when none is blocked. */
export function blockedFor(keys: string[]) {
  const now = Date.now();
  const left = Math.max(0, ...keys.map((k) => {
    const f = failures.get(k);
    return f && f.count >= LIMIT && f.until > now ? f.until - now : 0;
  }));
  return Math.ceil(left / 60_000);
}

export function recordFailure(keys: string[]) {
  const now = Date.now();
  sweep(now);
  for (const k of keys) {
    const f = failures.get(k);
    failures.set(k, f && f.until > now ? { count: f.count + 1, until: now + WINDOW_MS } : { count: 1, until: now + WINDOW_MS });
  }
}

export function clearFailures(keys: string[]) {
  keys.forEach((k) => failures.delete(k));
}
