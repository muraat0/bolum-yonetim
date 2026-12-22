const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { openDatabase } = require('../backend/db');

// Veritabanını ayrı bir süreçte açar ve açık tutar (çalışan portal gibi).
async function openInOtherProcess(dataDir) {
  const code = `require('./backend/db').openDatabase({ dataDir: process.argv[1] })
    .then(() => { console.log('acik'); setInterval(() => {}, 1000); })`;
  const child = spawn(process.execPath, ['-e', code, dataDir], { cwd: path.join(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'] });
  await once(child.stdout, 'data');
  return child;
}

test('açık olan gömülü veritabanı ikinci kez açılamaz, kapanınca sorunsuz açılır', async (t) => {
  const dataDir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bolum-')), 'pg');
  const child = await openInOtherProcess(dataDir);
  t.after(() => child.kill('SIGKILL'));

  await assert.rejects(openDatabase({ dataDir }), /zaten açık/);

  // Pencerenin aniden kapatılması: kilit geride kalmamalı.
  child.kill('SIGKILL');
  await once(child, 'exit');
  const db = await openDatabase({ dataDir });
  assert.equal((await db.query('SELECT * FROM schema_migrations')).length, 1);
  await db.close();
});
