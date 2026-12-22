const assert = require('node:assert/strict');

// Her test dosyası kendi boş veritabanıyla (bellekte) ayrı bir sunucu açar.
// BASE_URL verilirse hazır bir sunucu kullanılır (CI'da PostgreSQL sunucusuyla deneme).
async function startServer() {
  if (process.env.BASE_URL) return { url: process.env.BASE_URL, close() {} };
  const { openDatabase } = require('../backend/db');
  const { seed } = require('../backend/seed');
  const { createApp } = require('../backend/app');

  const db = await openDatabase({ dataDir: 'memory://' });
  await seed(db);
  const server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  return {
    db,
    url: `http://127.0.0.1:${server.address().port}`,
    async close() {
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
      await db.close();
    },
  };
}

async function request(url, method, path, body, cookie) {
  const res = await fetch(`${url}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json(), cookie: res.headers.get('set-cookie') };
}

async function login(url, email, password = '123456') {
  const r = await request(url, 'POST', '/auth/login', { login: email, password });
  assert.equal(r.status, 200, `${email} giriş yapamadı`);
  const cookie = r.cookie.split(';')[0];
  return (method, path, body) => request(url, method, path, body, cookie);
}

module.exports = { startServer, request, login };
