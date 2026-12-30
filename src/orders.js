export function getOrder(db, userId, orderId) {
  return db
    .prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
    .get(orderId, userId);
}

export function createOrder(db, userId, totalCents) {
  if (!Number.isInteger(totalCents) || totalCents <= 0) {
    throw new RangeError('totalCents must be a positive integer');
  }
  const { lastInsertRowid } = db
    .prepare('INSERT INTO orders (user_id, total_cents) VALUES (?, ?)')
    .run(userId, totalCents);
  return getOrder(db, userId, lastInsertRowid);
}
