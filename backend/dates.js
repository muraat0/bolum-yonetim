// Türkiye saatine göre bugünden n gün sonrası, YYYY-AA-GG biçiminde.
const dateInDays = (n, now = Date.now()) =>
  new Date(now + n * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

module.exports = { dateInDays };
