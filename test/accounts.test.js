import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { login, readSession, register } from '../src/auth.js';
import { reserveStock } from '../src/inventory.js';
import { transfer } from '../src/transfers.js';

test('registers, logs in and reads the session', () => {
  const db = openDb();
  const user = register(db, { email: 'a@example.com', password: 'test-password' });
  const session = readSession(login(db, 'a@example.com', 'test-password'));
  assert.equal(session.id, user.id);
  assert.equal(session.role, 'customer');
  assert.throws(() => login(db, 'a@example.com', 'nope'));
});

test('transfers money between wallets', () => {
  const db = openDb();
  db.exec("INSERT INTO users VALUES (1, 'a@example.com', 1000), (2, 'b@example.com', 0)");
  transfer(db, 1, 2, 400);
  const balances = db.prepare('SELECT balance_cents FROM users ORDER BY id').all();
  assert.deepEqual(balances.map((u) => u.balance_cents), [600, 400]);
});

test('reserves stock', () => {
  const db = openDb();
  db.exec("INSERT INTO products VALUES (1, 'Mug', 3)");
  reserveStock(db, 1, 2);
  assert.equal(db.prepare('SELECT stock FROM products').get().stock, 1);
});
