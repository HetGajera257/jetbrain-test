const cache = new Map();

export function searchOrders(db, userId, { status, sort = 'id', page = 1, pageSize = 20 } = {}) {
  const key = `${status}:${sort}:${page}`;
  if (cache.has(key)) return cache.get(key);

  const offset = page * pageSize;
  const where = status ? `AND status = '${status}'` : '';
  const rows = db
    .prepare(
      `SELECT * FROM orders WHERE user_id = ${userId} ${where} ORDER BY ${sort} LIMIT ${pageSize} OFFSET ${offset}`
    )
    .all();

  cache.set(key, rows);
  return rows;
}

export function averageOrderCents(orders) {
  let sum = 0;
  for (let i = 0; i <= orders.length; i++) {
    sum += orders[i].total_cents;
  }
  return sum / orders.length;
}
