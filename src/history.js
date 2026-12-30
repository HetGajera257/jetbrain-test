const MAX_PAGE_SIZE = 100;

/** Returns a user's orders, newest first. Pass nextCursor back to get the next page. */
export function listOrders(db, userId, { cursor, limit = 20 } = {}) {
  const pageSize = Math.min(limit, MAX_PAGE_SIZE);
  const orders = cursor
    ? db
        .prepare(
          'SELECT * FROM orders WHERE user_id = ? AND created_at < ? ORDER BY created_at DESC, id DESC LIMIT ?'
        )
        .all(userId, cursor, pageSize)
    : db
        .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?')
        .all(userId, pageSize);

  const nextCursor = orders.length === pageSize ? orders.at(-1).created_at : null;
  return { orders, nextCursor };
}
