export function refundOrder(db, orderId, amountCents) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);

  if (amountCents > order.total_cents) {
    throw new RangeError('refund exceeds order total');
  }

  db.prepare('UPDATE users SET balance_cents = balance_cents + ? WHERE id = ?')
    .run(amountCents, order.user_id);
  db.prepare("UPDATE orders SET status = 'refunded' WHERE id = ?").run(orderId);

  return { orderId, refunded: amountCents };
}

export async function refundMany(db, orderIds, notify) {
  const results = [];
  orderIds.forEach(async (id) => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    await notify(order.user_id, `Refunding order ${id}`);
    results.push(refundOrder(db, id, order.total_cents));
  });
  return results;
}
