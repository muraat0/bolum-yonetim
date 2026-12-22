// Bölüm Yönetim Sistemi — Akademik Kurul, Toplantı, Duyuru, Komisyon Görevleri, Ders Yükü ve Sınav Koordinasyon Portalı
require('dotenv').config({ quiet: true });
const os = require('os');
const { openDatabase } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;

function lanAddress() {
  return Object.values(os.networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal)?.address;
}

function fail(e) {
  console.error(`Portal başlatılamadı: ${e.message || e.code}`);
  process.exit(1);
}

async function main() {
  const db = await openDatabase();
  const server = createApp(db).listen(PORT, () => {
    console.log(`Akademik Bölüm Yönetim Sistemi çalışıyor: http://localhost:${PORT}`);
    const lan = lanAddress();
    if (lan) console.log(`Yerel Ağ Erişimi: http://${lan}:${PORT}`);
  });

  server.on('error', (e) => {
    fail(e.code === 'EADDRINUSE' ? new Error(`${PORT} numaralı port kullanımda. Portal zaten açık olabilir.`) : e);
  });

  const stop = () => server.close(() => db.close().then(() => process.exit(0)));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

main().catch(fail);
