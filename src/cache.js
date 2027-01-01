const DEFAULT_TTL_SECONDS = 60;
const entries = new Map();

/** Returns the cached value for a key, loading it when missing or expired. */
export function cached(key, load, { ttlSeconds = DEFAULT_TTL_SECONDS, now = Date.now } = {}) {
  const entry = entries.get(key);
  if (entry && entry.expiresAt > now()) return entry.value;

  const value = load();
  entries.set(key, { value, expiresAt: now() + ttlSeconds });
  return value;
}

/** The user's account overview, cached for a minute. */
export function accountSummary(db, userId, options) {
  return cached(
    'account-summary',
    () => ({
      user: db.prepare('SELECT id, email, balance_cents FROM users WHERE id = ?').get(userId),
      subscriptions: db.prepare('SELECT * FROM subscriptions WHERE user_id = ?').all(userId),
    }),
    options
  );
}
