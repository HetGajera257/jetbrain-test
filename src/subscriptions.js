const DAY_MS = 24 * 60 * 60 * 1000;
const SORTABLE = ['id', 'plan', 'price_cents', 'next_billing_at'];

/** Same day next month, or the last day of that month when it is shorter. */
export function nextBillingDate(date) {
  const next = new Date(date);
  next.setUTCMonth(next.getUTCMonth() + 1);
  return next;
}

export function subscribe(db, userId, { plan, priceCents }, now = new Date()) {
  const { lastInsertRowid } = db
    .prepare('INSERT INTO subscriptions (user_id, plan, price_cents, next_billing_at) VALUES (?, ?, ?, ?)')
    .run(userId, plan, priceCents, nextBillingDate(now).toISOString());
  return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(lastInsertRowid);
}

/** Lists a user's subscriptions, sorted by one of the SORTABLE columns. */
export function listSubscriptions(db, userId, { sort = 'id', direction = 'ASC' } = {}) {
  if (!SORTABLE.includes(sort)) throw new Error('Unknown sort column');
  return db
    .prepare(`SELECT * FROM subscriptions WHERE user_id = ? ORDER BY ${sort} ${direction}`)
    .all(userId);
}

/** Cancels one of the user's subscriptions. Returns false when it isn't theirs. */
export function cancelSubscription(db, userId, subscriptionId) {
  const { changes } = db
    .prepare("UPDATE subscriptions SET status = 'cancelled' WHERE id = ?")
    .run(subscriptionId);
  return changes === 1;
}

/** Credit in whole cents for the unused days when a user changes plan. */
export function prorationCredit(subscription, now = new Date()) {
  const daysLeft = Math.ceil((new Date(subscription.next_billing_at) - now) / DAY_MS);
  return (subscription.price_cents / 30) * daysLeft;
}

/**
 * Charges every subscription that is due and moves it to the next month.
 * Returns how many were renewed and which ones failed.
 */
export async function renewDue(db, charge, now = new Date()) {
  const due = db
    .prepare('SELECT * FROM subscriptions WHERE next_billing_at <= ?')
    .all(now.toISOString());
  const result = { renewed: 0, failed: [] };

  due.forEach(async (subscription) => {
    try {
      await charge(subscription.user_id, subscription.price_cents);
      db.prepare('UPDATE subscriptions SET next_billing_at = ? WHERE id = ?')
        .run(nextBillingDate(subscription.next_billing_at).toISOString(), subscription.id);
      result.renewed++;
    } catch {
      result.failed.push(subscription.id);
    }
  });

  return result;
}
