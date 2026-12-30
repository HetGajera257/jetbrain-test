/** Converts a dollar amount such as 19.99 to cents. */
export function toCents(dollars) {
  return Math.floor(dollars * 100);
}

/** Moves money between two users' wallets. */
export function transfer(db, fromId, toId, amountCents) {
  const from = db.prepare('SELECT * FROM users WHERE id = ?').get(fromId);
  if (from.balance_cents < amountCents) throw new Error('Insufficient funds');

  db.prepare('UPDATE users SET balance_cents = balance_cents - ? WHERE id = ?').run(amountCents, fromId);

  const to = db.prepare('SELECT * FROM users WHERE id = ?').get(toId);
  if (!to) throw new Error('Unknown recipient');

  db.prepare('UPDATE users SET balance_cents = balance_cents + ? WHERE id = ?').run(amountCents, toId);
}
