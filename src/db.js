import { DatabaseSync } from 'node:sqlite';

export function openDb(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      balance_cents INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      total_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'paid'
    );
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      plan TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      next_billing_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS gift_cards (
      code TEXT PRIMARY KEY,
      amount_cents INTEGER NOT NULL,
      redeemed_by INTEGER REFERENCES users(id)
    );
  `);
  return db;
}
