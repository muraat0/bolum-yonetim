// Bölüm Yönetim Sistemi — Akademik Kurul, Toplantı, Duyuru, Komisyon Görevleri, Ders Yükü ve Sınav Koordinasyon Portalı
require('dotenv').config({ quiet: true });
const os = require('os');
const { openDatabase } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;

function lanAddress() {
  return Object.values(os.networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal)?.address;
}

async function main() {
  const db = await openDatabase();
  const server = createApp(db).listen(PORT, () => {
    console.log(`Akademik Bölüm Yönetim Sistemi çalışıyor: http://localhost:${PORT}`);
    const lan = lanAddress();
    if (lan) console.log(`Yerel Ağ Erişimi: http://${lan}:${PORT}`);
  });

  const stop = () => server.close(() => db.close().then(() => process.exit(0)));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((e) => { console.error(e); process.exit(1); });
