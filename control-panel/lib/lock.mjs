/**
 * A tiny lease lock stored in the meta table, so a scheduled collection and a
 * user-triggered refresh never run at the same time against one DB. The lease
 * self-expires (TTL) so a crashed run cannot wedge the scheduler forever: a
 * stale lock is reclaimed on the next attempt. node:sqlite is synchronous and
 * single-process here, so the read-then-write is effectively atomic.
 */
const LOCK_KEY = "collect.lock";
const DEFAULT_TTL_MS = 30 * 60 * 1000; // 30 minutes

function parse(meta) {
  if (!meta?.value) return null;
  try {
    return JSON.parse(meta.value);
  } catch {
    return null;
  }
}

export function acquireCollectLock(store, { ttlMs = DEFAULT_TTL_MS, now = Date.now } = {}) {
  const current = parse(store.getMeta(LOCK_KEY));
  const t = now();
  if (current && current.expiresAt > t) {
    return { acquired: false, heldSince: current.at, expiresAt: new Date(current.expiresAt).toISOString() };
  }
  const token = `${t}-${Math.random().toString(36).slice(2, 10)}`;
  store.setMeta(LOCK_KEY, { token, at: new Date(t).toISOString(), expiresAt: t + ttlMs });
  return { acquired: true, token };
}

export function releaseCollectLock(store, token) {
  const current = parse(store.getMeta(LOCK_KEY));
  // Only the holder clears it; a run that lost its lease to a reclaim leaves the
  // new holder's lock intact.
  if (current && current.token === token) {
    store.setMeta(LOCK_KEY, { token: null, at: null, expiresAt: 0 });
    return true;
  }
  return false;
}
