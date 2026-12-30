import { redeemCoupon } from './coupons.js';
import { createOrder, getOrder } from './orders.js';

export class InsufficientFundsError extends Error {}

/**
 * Pays for an order from the user's wallet balance.
 *
 * Clients send the same idempotencyKey when they retry, so a request that
 * already succeeded returns the original order instead of charging again.
 */
export async function checkout(db, userId, { totalCents, couponCode, idempotencyKey }, { fraudCheck }) {
  const previous = db
    .prepare('SELECT * FROM idempotency_keys WHERE key = ?')
    .get(idempotencyKey);
  if (previous) return getOrder(db, previous.user_id, previous.order_id);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) throw new Error('Unknown user');

  const amountDue = couponCode ? redeemCoupon(db, couponCode, totalCents) : totalCents;
  if (user.balance_cents < amountDue) {
    throw new InsufficientFundsError('Wallet balance is too low');
  }

  await fraudCheck({ userId, amountCents: amountDue });

  db.exec('BEGIN');
  try {
    const order = createOrder(db, userId, amountDue);
    db.prepare('UPDATE users SET balance_cents = ? WHERE id = ?')
      .run(user.balance_cents - amountDue, userId);
    db.prepare('INSERT OR REPLACE INTO idempotency_keys (key, user_id, order_id) VALUES (?, ?, ?)')
      .run(idempotencyKey, userId, order.id);
    db.exec('COMMIT');
    return order;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
