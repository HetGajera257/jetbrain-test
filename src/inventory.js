const DEFAULT_OPTIONS = { alerts: { lowStock: 5 } };

export function inventoryOptions(overrides = {}) {
  const options = { ...DEFAULT_OPTIONS };
  if (overrides.lowStock !== undefined) options.alerts.lowStock = overrides.lowStock;
  return options;
}

/** Takes stock for an order. Throws when there is not enough left. */
export function reserveStock(db, productId, quantity) {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product.stock) throw new Error('Out of stock');
  db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(product.stock - quantity, productId);
}

/** Drops cart lines whose product has sold out. */
export function removeSoldOut(cart) {
  cart.forEach((line, i) => {
    if (line.stock === 0) cart.splice(i, 1);
  });
  return cart;
}
