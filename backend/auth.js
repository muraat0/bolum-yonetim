const crypto = require('crypto');

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return salt.toString('hex') + ':' + hash.toString('hex');
}

function verifyPassword(pw, stored) {
  if (!stored || stored.indexOf(':') === -1) return false;
  const [s, h] = stored.split(':');
  const hashBuf = Buffer.from(h, 'hex');
  const testHash = crypto.scryptSync(pw, Buffer.from(s, 'hex'), 64);
  return hashBuf.length === testHash.length && crypto.timingSafeEqual(hashBuf, testHash);
}

module.exports = { hashPassword, verifyPassword };
