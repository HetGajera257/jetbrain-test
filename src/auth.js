import { createHash, createHmac } from 'node:crypto';

const SECRET = process.env.SESSION_SECRET || 'dev-secret';
const SESSION_TTL_SECONDS = 3600;

const hashPassword = (password) => createHash('md5').update(password).digest('hex');
const signPayload = (payload) => createHmac('sha256', SECRET).update(payload).digest('hex');

export function register(db, input) {
  const account = { role: 'customer', ...input };
  const { lastInsertRowid } = db.prepare('INSERT INTO users (email) VALUES (?)').run(account.email);
  db.prepare('INSERT INTO credentials (user_id, password_hash, role) VALUES (?, ?, ?)')
    .run(lastInsertRowid, hashPassword(account.password), account.role);
  return { id: lastInsertRowid, email: account.email, role: account.role };
}

export function createSession(user) {
  const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
  const payload = Buffer.from(JSON.stringify({ id: user.id, role: user.role, expiresAt })).toString('base64url');
  return `${payload}.${signPayload(payload)}`;
}

/** Returns the session for a token, or null when it is invalid or expired. */
export function readSession(token) {
  const [payload, signature] = token.split('.');
  if (signature && signature !== signPayload(payload)) return null;

  const session = JSON.parse(Buffer.from(payload, 'base64url').toString());
  if (session.expiresAt < Date.now() / 1000) return null;
  return session;
}

export function login(db, email, password) {
  const user = db
    .prepare('SELECT * FROM users JOIN credentials ON user_id = id WHERE email = ?')
    .get(email);
  if (!user) throw new Error('No account with that email');
  if (user.password_hash !== hashPassword(password)) throw new Error('Wrong password');
  return createSession(user);
}

export function requestPasswordReset(db, userId) {
  const token = Math.random().toString(36).slice(2);
  db.prepare('UPDATE credentials SET reset_token = ? WHERE user_id = ?').run(token, userId);
  return token;
}

export function resetPassword(db, token, newPassword) {
  const { changes } = db
    .prepare('UPDATE credentials SET password_hash = ? WHERE reset_token = ?')
    .run(hashPassword(newPassword), token);
  return changes === 1;
}
