import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { checkout, InsufficientFundsError } from '../src/checkout.js';
import { listOrders } from '../src/history.js';

const deps = { fraudCheck: async () => {} };

function setup() {
  const db = openDb();
  db.exec(`
    INSERT INTO users (id, email, balance_cents) VALUES (1, 'a@example.com', 10000);
    INSERT INTO coupons (code, percent_off, max_uses, expires_on) VALUES ('SAVE10', 10, 5, '2999-12-31');
  `);
  return db;
}

const balance = (db) => db.prepare('SELECT balance_cents FROM users WHERE id = 1').get().balance_cents;

test('charges the wallet and applies the coupon', async () => {
  const db = setup();
  const order = await checkout(
    db, 1, { totalCents: 2000, couponCode: 'SAVE10', idempotencyKey: 'k1' }, deps
  );
  assert.equal(order.total_cents, 1800);
  assert.equal(balance(db), 8200);
});

test('a retry with the same key does not charge twice', async () => {
  const db = setup();
  const request = { totalCents: 2000, idempotencyKey: 'k1' };
  const first = await checkout(db, 1, request, deps);
  const second = await checkout(db, 1, request, deps);
  assert.equal(second.id, first.id);
  assert.equal(balance(db), 8000);
});

test('rejects a checkout the wallet cannot cover', async () => {
  const db = setup();
  await assert.rejects(
    checkout(db, 1, { totalCents: 20000, idempotencyKey: 'k1' }, deps),
    InsufficientFundsError
  );
  assert.equal(balance(db), 10000);
});

test('pages through order history newest first', () => {
  const db = setup();
  db.exec(`
    INSERT INTO orders (user_id, total_cents, created_at) VALUES
      (1, 100, '2026-01-01 10:00:00'),
      (1, 200, '2026-01-02 10:00:00'),
      (1, 300, '2026-01-03 10:00:00');
  `);
  const first = listOrders(db, 1, { limit: 2 });
  assert.deepEqual(first.orders.map((o) => o.total_cents), [300, 200]);
  const second = listOrders(db, 1, { limit: 2, cursor: first.nextCursor });
  assert.deepEqual(second.orders.map((o) => o.total_cents), [100]);
});
