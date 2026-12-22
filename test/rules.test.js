// Veri bütünlüğü ve güvenlik kuralları.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, login, request } = require('./helpers');

let server, admin, ayse, murat;

before(async () => {
  server = await startServer();
  admin = await login(server.url, 'admin@ornek.com');
  ayse = await login(server.url, 'ogretmen@ornek.com');
  murat = await login(server.url, 'muratagitcinar@gmail.com');
});
after(() => server.close());

const exam = async (client, code) => {
  const course = (await admin('GET', '/courses')).body.courses.find((c) => c.code === code);
  return (await client('POST', '/exams', { courseId: course.id, date: '2027-01-15', time: '09:00', room: 'A-1' })).body.exam;
};

test('sınavı ilgisi olmayan akademisyen silemez', async () => {
  const e = await exam(admin, 'BST204');
  assert.equal((await ayse('DELETE', `/exams/${e.id}`)).status, 403);
});

test('sınavı dersin hocası, ekleyen kişi ve yönetici silebilir', async () => {
  assert.equal((await murat('DELETE', `/exams/${(await exam(admin, 'BST204')).id}`)).status, 200);
  assert.equal((await ayse('DELETE', `/exams/${(await exam(ayse, 'BST204')).id}`)).status, 200);
  assert.equal((await admin('DELETE', `/exams/${(await exam(ayse, 'BST204')).id}`)).status, 200);
});

test('geçersiz tarih ve saat reddedilir', async () => {
  const meeting = { title: 'T', location: 'S', agenda: 'G', date: '2027-01-15', time: '10:00' };
  assert.equal((await ayse('POST', '/meetings', { ...meeting, date: '2027-02-31' })).status, 400);
  assert.equal((await ayse('POST', '/meetings', { ...meeting, date: 'yarın' })).status, 400);
  assert.equal((await ayse('POST', '/meetings', { ...meeting, time: '25:00' })).status, 400);
});

test('olmayan kayda bağlantı kurulamaz', async () => {
  const user = { name: 'A', email: 'a@ornek.com', password: 'gizli1', departmentId: 'yok' };
  const r = await admin('POST', '/admin/users', user);
  assert.equal(r.status, 400);
  assert.equal(r.body.error, 'Bölüm bulunamadı');

  const course = (await admin('GET', '/courses')).body.courses[0];
  assert.equal((await admin('PUT', `/courses/${course.id}`, { teacherId: 'yok' })).status, 400);
  assert.equal((await admin('POST', '/exams', { courseId: course.id, date: '2027-01-15', time: '09:00', room: 'A', observerId: 'yok' })).status, 400);
});

test('hesap silinince kişinin toplantısı kalır, düzenleyeni boşalır', async () => {
  const { user } = (await admin('POST', '/admin/users', { name: 'Geçici', email: 'gecici@ornek.com', password: 'gizli1' })).body;
  const gecici = await login(server.url, 'gecici@ornek.com', 'gizli1');
  const { meeting } = (await gecici('POST', '/meetings', { title: 'T', location: 'S', agenda: 'G', date: '2027-01-15', time: '10:00' })).body;
  await admin('DELETE', `/admin/users/${user.id}`);
  const kept = (await admin('GET', '/meetings')).body.meetings.find((m) => m.id === meeting.id);
  assert.equal(kept.organizerName, 'Bölüm Başkanlığı');
  assert.equal((await gecici('GET', '/me')).body.user, null);
});

test('bozuk çerez sunucu hatasına yol açmaz', async () => {
  const r = await fetch(`${server.url}/api/me`, { headers: { Cookie: 'byid=%E0%A4%A' } });
  assert.equal(r.status, 200);
});

test('art arda 10 hatalı girişten sonra giriş geçici olarak kilitlenir', async () => {
  const attempt = (password) => request(server.url, 'POST', '/auth/login', { login: 'admin@ornek.com', password });
  for (let i = 0; i < 10; i++) assert.equal((await attempt('yanlis')).status, 400);
  assert.equal((await attempt('123456')).status, 429);
});
