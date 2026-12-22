const test = require('node:test');
const assert = require('node:assert/strict');
const { dateInDays } = require('../backend/dates');

test('gün, sunucunun saat diliminden bağımsız olarak Türkiye saatine göre hesaplanır', () => {
  const afterMidnight = Date.parse('2026-12-22T22:00:00Z'); // Türkiye'de 23 Aralık 01:00
  assert.equal(dateInDays(0, afterMidnight), '2026-12-23');
  assert.equal(dateInDays(9, afterMidnight), '2027-01-01');
});
