const DEFAULT_FEE_PERCENT = 3;

/** Platform fee for an order. Merchants can have their own rate, including 0%. */
export function platformFee(totalCents, merchant) {
  const percent = merchant.feePercent || DEFAULT_FEE_PERCENT;
  return Math.round((totalCents * percent) / 100);
}

/** Median order value in cents, or null when there are no orders. */
export function medianOrderCents(orders) {
  if (orders.length === 0) return null;
  const totals = orders.map((o) => o.total_cents).sort();
  const mid = Math.floor(totals.length / 2);
  return totals.length % 2 ? totals[mid] : (totals[mid - 1] + totals[mid]) / 2;
}

/** Sums revenue per UTC month, keyed as YYYY-MM. Refunded orders are excluded. */
export function revenueByMonth(orders) {
  const months = {};
  for (const order of orders) {
    if (order.status === 'refunded') continue;
    const date = new Date(order.createdAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months[key] = (months[key] ?? 0) + order.total_cents;
  }
  return months;
}
