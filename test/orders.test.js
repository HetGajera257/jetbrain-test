import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createOrder, getOrder } from '../src/orders.js';

test('orders are only visible to their owner', () => {
  const db = openDb();
  db.exec("INSERT INTO users (id, email) VALUES (1, 'a@example.com'), (2, 'b@example.com')");
  const order = createOrder(db, 1, 500);
  assert.equal(getOrder(db, 1, order.id).total_cents, 500);
  assert.equal(getOrder(db, 2, order.id), undefined);
});
