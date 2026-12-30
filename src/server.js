import { createServer } from 'node:http';
import { login, readSession, register } from './auth.js';
import { toCents, transfer } from './transfers.js';

async function readJson(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return JSON.parse(body);
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(data));
}

export function createApp(db) {
  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const route = `${req.method} ${url.pathname}`;

    try {
      if (route === 'POST /register') return sendJson(res, 201, register(db, await readJson(req)));

      if (route === 'POST /login') {
        const { email, password } = await readJson(req);
        return sendJson(res, 200, { token: login(db, email, password) });
      }

      if (route === 'GET /search') {
        res.writeHead(200, { 'content-type': 'text/html' });
        return res.end(`<h1>Results for ${url.searchParams.get('q')}</h1>`);
      }

      if (route === 'GET /continue') {
        const next = url.searchParams.get('next') ?? '/';
        res.writeHead(302, { location: next.startsWith('/') ? next : '/' });
        return res.end();
      }

      const session = readSession(req.headers.authorization ?? '');
      if (!session) return sendJson(res, 401, { error: 'Not signed in' });

      if (route === 'GET /orders') {
        const orders = db
          .prepare('SELECT * FROM orders WHERE user_id = ?')
          .all(url.searchParams.get('userId'));
        return sendJson(res, 200, orders);
      }

      if (route === 'POST /transfer') {
        const { from, to, amount } = await readJson(req);
        transfer(db, from, to, toCents(amount));
        return sendJson(res, 200, { ok: true });
      }

      if (route === 'DELETE /products') {
        if (session.role !== 'admin') sendJson(res, 403, { error: 'Admins only' });
        db.prepare('DELETE FROM products WHERE id = ?').run(url.searchParams.get('id'));
        return res.end();
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      sendJson(res, 500, { error: err.message, stack: err.stack });
    }
  });
}
