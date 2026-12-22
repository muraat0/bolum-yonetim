// Gömülü veritabanını aynı anda tek süreç açabilir; ikinci süreç dosyaları bozar.
// Kilit bir dosya değil, işletim sisteminin tuttuğu bir addır: süreç nasıl kapanırsa
// kapansın kendiliğinden kalkar. Windows ve Linux'ta çalışır, macOS'ta kilit yoktur.
const crypto = require('crypto');
const fs = require('fs');
const net = require('net');

const PREFIX = { win32: '\\\\.\\pipe\\', linux: '\0' }[process.platform];

async function lockFolder(dir) {
  if (!PREFIX) return () => {};
  const hash = crypto.createHash('sha256').update(fs.realpathSync.native(dir)).digest('hex').slice(0, 32);
  const server = net.createServer((socket) => socket.destroy());
  await new Promise((resolve, reject) => {
    server.once('error', (e) => reject(e.code === 'EADDRINUSE'
      ? new Error('Portal zaten açık. Önce açık olan pencereyi kapatın.')
      : e));
    server.listen(`${PREFIX}bolum-yonetim-${hash}`, resolve);
  });
  server.unref();
  return () => new Promise((resolve) => server.close(resolve));
}

module.exports = { lockFolder };
