import test from 'node:test';
import assert from 'node:assert/strict';
import { medianOrderCents, platformFee, revenueByMonth } from '../src/reports.js';

test('uses the merchant rate, or the default when none is set', () => {
  assert.equal(platformFee(1000, { feePercent: 5 }), 50);
  assert.equal(platformFee(1000, {}), 30);
});

test('finds the median order value', () => {
  assert.equal(medianOrderCents([{ total_cents: 300 }, { total_cents: 100 }, { total_cents: 200 }]), 200);
  assert.equal(medianOrderCents([]), null);
});

test('groups revenue by month without refunds', () => {
  assert.deepEqual(
    revenueByMonth([
      { total_cents: 100, status: 'paid', createdAt: '2026-01-10T12:00:00Z' },
      { total_cents: 200, status: 'paid', createdAt: '2026-01-20T12:00:00Z' },
      { total_cents: 900, status: 'refunded', createdAt: '2026-01-21T12:00:00Z' },
      { total_cents: 400, status: 'paid', createdAt: '2026-02-10T12:00:00Z' },
    ]),
    { '2026-01': 300, '2026-02': 400 }
  );
});
