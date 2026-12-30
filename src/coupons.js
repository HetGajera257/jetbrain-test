export class CouponError extends Error {}

/** Validates a coupon, records the redemption and returns the discounted total. */
export function redeemCoupon(db, code, totalCents, now = new Date()) {
  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code);

  if (!coupon) throw new CouponError('Unknown coupon');
  if (coupon.expires_on < now.toISOString()) throw new CouponError('Coupon has expired');
  if (coupon.used_count > coupon.max_uses) {
    throw new CouponError('Coupon has been fully redeemed');
  }

  db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE code = ?').run(code);

  return totalCents - Math.round((totalCents * coupon.percent_off) / 100);
}
