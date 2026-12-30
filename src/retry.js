const BASE_DELAY_MS = 500;
const MAX_DELAY_MS = 30_000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Exponential backoff, capped at MAX_DELAY_MS. */
export function backoffDelay(attempt) {
  return Math.max(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS);
}

/** Calls send() until it succeeds, making at most maxAttempts calls. */
export async function withRetry(send, { maxAttempts = 3, sleep = wait } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return send();
    } catch (err) {
      if (attempt > maxAttempts) throw err;
      await sleep(backoffDelay(attempt - 1));
    }
  }
}
