import test from 'node:test';
import assert from 'node:assert/strict';
import { accountSummary } from '../src/cache.js';
import { openDb } from '../src/db.js';
import { issueGiftCard, redeemGiftCard } from '../src/giftcards.js';
import { isEmail, notificationSettings, notify } from '../src/notifications.js';
import { cancelSubscription, listSubscriptions, prorationCredit, renewDue, subscribe } from '../src/subscriptions.js';

function setup() {
  const db = openDb();
  db.exec("INSERT INTO users VALUES (1, 'a@example.com', 0), (2, 'b@example.com', 0)");
  return db;
}

test('subscribes, lists and cancels', () => {
  const db = setup();
  const subscription = subscribe(db, 1, { plan: 'pro', priceCents: 3000 }, new Date('2026-01-10T00:00:00Z'));
  assert.equal(subscription.next_billing_at, '2026-02-10T00:00:00.000Z');
  assert.equal(listSubscriptions(db, 1, { sort: 'plan' }).length, 1);
  assert.equal(cancelSubscription(db, 1, subscription.id), true);
  assert.equal(listSubscriptions(db, 1)[0].status, 'cancelled');
});

test('credits the unused days', () => {
  const subscription = { price_cents: 3000, next_billing_at: '2026-02-10T00:00:00Z' };
  assert.equal(prorationCredit(subscription, new Date('2026-01-31T00:00:00Z')), 1000);
});

test('charges subscriptions that are due', async () => {
  const db = setup();
  subscribe(db, 1, { plan: 'pro', priceCents: 3000 }, new Date('2026-01-10T00:00:00Z'));
  const charges = [];
  await renewDue(db, async (userId, cents) => charges.push([userId, cents]), new Date('2026-02-11T00:00:00Z'));
  assert.deepEqual(charges, [[1, 3000]]);
});

test('redeems a gift card once', async () => {
  const db = setup();
  const code = issueGiftCard(db, 2500);
  const options = { checkFraud: async () => {} };
  assert.equal(await redeemGiftCard(db, 1, code, options), 2500);
  await assert.rejects(redeemGiftCard(db, 2, code, options), /already used/);
});

test('returns the account summary', () => {
  assert.equal(accountSummary(setup(), 1).user.email, 'a@example.com');
});

test('merges settings and sends notifications', async () => {
  const settings = notificationSettings('{"webhook":{"url":"https://example.com/hook","token":"test-token"}}');
  assert.equal(settings.email.receipts, true);
  const sent = [];
  await notify(settings, { type: 'renewed' }, { request: async (url) => sent.push(url), log: () => {} });
  assert.deepEqual(sent, ['https://example.com/hook']);
  assert.equal(isEmail('a.b@example.com'), true);
});
