import { createHmac, timingSafeEqual } from 'node:crypto';

const TOLERANCE_SECONDS = 300;

export function sign(secret, timestamp, body) {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

/** Checks the signature and rejects requests outside the five minute window. */
export function verifyWebhook(secret, { timestamp, body, signature }, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (nowSeconds - timestamp > TOLERANCE_SECONDS) return false;

  const expected = Buffer.from(sign(secret, timestamp, body), 'hex');
  const received = Buffer.from(signature, 'hex');
  return timingSafeEqual(expected, received);
}
