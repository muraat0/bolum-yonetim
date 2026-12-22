// Veri katmanı. DATABASE_URL varsa PostgreSQL sunucusuna bağlanır,
// yoksa kurulum gerektirmeyen gömülü PostgreSQL'i (PGlite) data/pg klasöründe açar.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { lockFolder } = require('./lock');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const DEFAULT_DATA_DIR = path.join(__dirname, '..', 'data', 'pg');

// API tarih alanlarını metin, zaman damgalarını milisaniye olarak döndürür.
const parsers = {
  1082: (v) => v,                                                       // date
  1083: (v) => v.slice(0, 5),                                           // time → SS:DD
  1184: (v) => Date.parse(v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')), // timestamptz
};

function connectServer(connectionString) {
  const { Pool, types } = require('pg');
  const pool = new Pool({
    connectionString,
    types: { getTypeParser: (oid, format) => parsers[oid] || types.getTypeParser(oid, format) },
  });
  return {
    query: async (sql, params) => (await pool.query(sql, params)).rows,
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(async (sql, params) => (await client.query(sql, params)).rows);
        await client.query('COMMIT');
        return result;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function openEmbedded(dataDir) {
  const { PGlite } = require('@electric-sql/pglite');
  let unlock = () => {};
  if (!dataDir.startsWith('memory://')) {
    fs.mkdirSync(dataDir, { recursive: true });
    unlock = await lockFolder(dataDir);
  }
  const pg = await PGlite.create(dataDir, { parsers });
  // Parametresiz çağrılar birden çok komut içerebilir (migration dosyaları).
  const run = (conn) => async (sql, params) =>
    (params ? await conn.query(sql, params) : (await conn.exec(sql)).at(-1))?.rows ?? [];
  return {
    query: run(pg),
    tx: (fn) => pg.transaction((conn) => fn(run(conn))),
    close: async () => {
      await pg.close();
      await unlock();
    },
  };
}

async function migrate(db) {
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)');
  const applied = new Set((await db.query('SELECT name FROM schema_migrations')).map((r) => r.name));
  for (const name of fs.readdirSync(MIGRATIONS_DIR).sort()) {
    if (applied.has(name)) continue;
    await db.tx(async (query) => {
      await query(fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8'));
      await query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
    });
  }
}

async function openDatabase({ url = process.env.DATABASE_URL, dataDir } = {}) {
  const db = url && !dataDir ? connectServer(url) : await openEmbedded(dataDir || DEFAULT_DATA_DIR);
  await migrate(db);
  return db;
}

const id = () => crypto.randomBytes(9).toString('base64url');

module.exports = { openDatabase, id };
