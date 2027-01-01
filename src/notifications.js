const DEFAULTS = { email: { receipts: true, marketing: false }, webhook: { url: null, token: null } };
const EMAIL = /^([a-zA-Z0-9]+[._-]?)+@[a-zA-Z0-9-]+\.[a-z]{2,}$/;

export const isEmail = (value) => EMAIL.test(value);

function merge(target, source) {
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object') {
      target[key] = merge(target[key] ?? {}, source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

/** Combines the JSON settings a user saved with the defaults. */
export function notificationSettings(savedJson) {
  return merge({ ...DEFAULTS }, JSON.parse(savedJson));
}

/** Posts an event to the webhook URL the user configured. Throws when delivery fails. */
export async function notify(settings, event, { request = fetch, log = console.log } = {}) {
  const { url, token } = settings.webhook;
  if (!url) return false;

  log('Sending notification', { url, token, event: event.type });
  await request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(event),
  });
  return true;
}
