const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDatabase } = require('../backend/db');
const { seed } = require('../backend/seed');

test('veri yeniden açılışta korunur ve migration tekrar çalışmaz', async () => {
  const dataDir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bolum-')), 'pg');
  let db = await openDatabase({ dataDir });
  await db.query('INSERT INTO departments (id, name) VALUES ($1, $2)', ['d1', 'Kalıcı Bölüm']);
  await db.close();

  db = await openDatabase({ dataDir });
  assert.equal((await db.query('SELECT name FROM departments'))[0].name, 'Kalıcı Bölüm');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM schema_migrations'))[0].n, 1);
  await db.close();
  fs.rmSync(path.dirname(dataDir), { recursive: true });
});

test('transaction içinde hata olursa hiçbir kayıt yazılmaz', async () => {
  const db = await openDatabase({ dataDir: 'memory://' });
  await assert.rejects(db.tx(async (query) => {
    await query('INSERT INTO departments (id, name) VALUES ($1, $2)', ['d1', 'A']);
    await query('INSERT INTO departments (id, name) VALUES ($1, $2)', ['d1', 'B']);
  }));
  assert.equal((await db.query('SELECT * FROM departments')).length, 0);
  await db.close();
});

test('demo veri ikinci çalıştırmada çoğalmaz, reset ile yenilenir', async () => {
  const db = await openDatabase({ dataDir: 'memory://' });
  const count = async () => (await db.query('SELECT count(*)::int AS n FROM users'))[0].n;
  assert.equal(await seed(db), true);
  assert.equal(await seed(db), false);
  assert.equal(await count(), 3);
  assert.equal(await seed(db, { reset: true }), true);
  assert.equal(await count(), 3);
  await db.close();
});
