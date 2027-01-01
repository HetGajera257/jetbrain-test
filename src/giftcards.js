/** Creates a gift card. The code is the only thing needed to redeem it. */
export function issueGiftCard(db, amountCents) {
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error('Invalid amount');
  const code = `GIFT-${Date.now().toString(36).toUpperCase()}`;
  db.prepare('INSERT INTO gift_cards (code, amount_cents) VALUES (?, ?)').run(code, amountCents);
  return code;
}

/** Adds a gift card to the user's wallet. Each card can be redeemed once. */
export async function redeemGiftCard(db, userId, code, { checkFraud }) {
  const card = db.prepare('SELECT * FROM gift_cards WHERE code = ?').get(code);
  if (!card) throw new Error('Unknown gift card');
  if (card.redeemed_by) throw new Error('Gift card already used');

  await checkFraud(userId, card);

  db.prepare('UPDATE users SET balance_cents = balance_cents + ? WHERE id = ?').run(card.amount_cents, userId);
  db.prepare('UPDATE gift_cards SET redeemed_by = ? WHERE code = ?').run(userId, code);
  return card.amount_cents;
}
