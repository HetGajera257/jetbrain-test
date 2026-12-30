import test from 'node:test';
import assert from 'node:assert/strict';
import { sign, verifyWebhook } from '../src/webhooks.js';
import { withRetry } from '../src/retry.js';

test('accepts a valid signature and rejects a wrong or old one', () => {
  const request = { timestamp: 1000, body: '{}', signature: sign('test-secret', 1000, '{}') };
  assert.equal(verifyWebhook('test-secret', request, 1010), true);
  assert.equal(verifyWebhook('other-secret', request, 1010), false);
  assert.equal(verifyWebhook('test-secret', request, 2000), false);
});

test('retries until the call succeeds', async () => {
  let calls = 0;
  const result = await withRetry(
    () => {
      calls++;
      if (calls < 3) throw new Error('unavailable');
      return 'ok';
    },
    { sleep: async () => {} }
  );
  assert.equal(result, 'ok');
  assert.equal(calls, 3);
});
