// API davranış testleri. Gerçek HTTP istekleri ve gerçek bir PostgreSQL (PGlite) kullanır.
// BASE_URL verilirse testler o adreste çalışan sunucuya karşı koşar.
const { test, before, after, describe } = require('node:test');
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

const findCourse = async (code) => (await admin('GET', '/courses')).body.courses.find((c) => c.code === code);
const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

const newMeeting = (client, extra = {}) => client('POST', '/meetings', {
  title: 'Test toplantısı', date: tomorrow(), time: '10:00', location: 'Salon', agenda: 'Gündem', ...extra,
});
const newTask = (client, assigneeId, extra = {}) => client('POST', '/tasks', { title: 'Test görevi', assigneeId, dueDate: tomorrow(), ...extra });

describe('kimlik doğrulama', () => {
  test('doğru şifre 14 günlük HttpOnly çerez döndürür', async () => {
    const r = await request(server.url, 'POST', '/auth/login', { login: 'ADMIN@ornek.com', password: '123456' });
    assert.equal(r.status, 200);
    assert.equal(r.body.user.role, 'admin');
    assert.match(r.cookie, /HttpOnly/);
    assert.match(r.cookie, /Max-Age=1209600/);
  });

  test('yanlış şifre 400 döndürür', async () => {
    const r = await request(server.url, 'POST', '/auth/login', { login: 'admin@ornek.com', password: 'yanlis' });
    assert.equal(r.status, 400);
    assert.equal(r.cookie, null);
  });

  test('oturumsuz istek 401 döndürür', async () => {
    for (const p of ['/departments', '/faculty', '/meetings', '/tasks', '/courses', '/exams', '/announcements', '/lounge', '/sidebar-pulse']) {
      assert.equal((await request(server.url, 'GET', p)).status, 401, p);
    }
  });

  test('çıkış yapınca oturum geçersiz olur', async () => {
    const c = await login(server.url, 'ogretmen@ornek.com');
    assert.equal((await c('GET', '/me')).body.user.email, 'ogretmen@ornek.com');
    await c('POST', '/auth/logout');
    assert.equal((await c('GET', '/me')).body.user, null);
  });

  test('yanıtlarda parola özeti yer almaz', async () => {
    const r = await admin('GET', '/faculty');
    assert.equal(r.body.faculty.length >= 3, true);
    assert.equal(JSON.stringify(r.body).includes('password'), false);
  });
});

describe('bölümler', () => {
  test('liste öğretim elemanı ve ders sayılarını içerir', async () => {
    const d = (await ayse('GET', '/departments')).body.departments.find((x) => x.code === 'BST');
    assert.equal(d.teacherCount, 2);
    assert.equal(d.courseCount, 2);
    assert.equal(typeof d.createdAt, 'number');
  });

  test('akademisyen bölüm ekleyemez', async () => {
    assert.equal((await ayse('POST', '/departments', { name: 'X' })).status, 403);
  });

  test('yönetici bölüm ekler ve boş bölümü siler', async () => {
    const { department } = (await admin('POST', '/departments', { name: 'Yeni Bölüm', code: 'YB' })).body;
    assert.equal(department.name, 'Yeni Bölüm');
    assert.equal((await admin('DELETE', `/departments/${department.id}`)).status, 200);
    assert.equal((await admin('DELETE', `/departments/${department.id}`)).status, 404);
  });

  test('dersi olan bölüm silinemez', async () => {
    const d = (await admin('GET', '/departments')).body.departments.find((x) => x.code === 'BST');
    assert.equal((await admin('DELETE', `/departments/${d.id}`)).status, 400);
  });
});

describe('akademik kadro', () => {
  const user = (extra) => ({ name: 'Deneme Hoca', email: 'deneme@ornek.com', password: 'gizli1', title: 'Doçent', ...extra });

  test('yönetici hesap açar, güncel unvanla görünür, silinebilir', async () => {
    const r = await admin('POST', '/admin/users', user());
    assert.equal(r.status, 200);
    assert.equal(r.body.user.name, 'Doç. Dr. Deneme Hoca');
    assert.equal(r.body.user.rawName, 'Deneme Hoca');
    assert.ok(await login(server.url, 'deneme@ornek.com', 'gizli1'));
    assert.equal((await admin('DELETE', `/admin/users/${r.body.user.id}`)).status, 200);
  });

  test('geçersiz hesap bilgileri reddedilir', async () => {
    assert.equal((await admin('POST', '/admin/users', user({ email: 'OGRETMEN@ornek.com' }))).status, 400);
    assert.equal((await admin('POST', '/admin/users', user({ password: '123' }))).status, 400);
    assert.equal((await admin('POST', '/admin/users', user({ title: 'Kaptan' }))).status, 400);
    assert.equal((await admin('POST', '/admin/users', user({ name: '' }))).status, 400);
    assert.equal((await ayse('POST', '/admin/users', user())).status, 403);
  });

  test('akademisyen kendi profilini günceller, başkasınınkini güncelleyemez', async () => {
    const me = (await ayse('GET', '/me')).body.user;
    const other = (await murat('GET', '/me')).body.user;
    const body = { name: me.rawName, email: me.email, title: me.title, office: 'C-1' };
    const r = await ayse('PUT', `/admin/users/${me.id}`, body);
    assert.equal(r.body.user.office, 'C-1');
    assert.equal(r.body.user.departmentId, me.departmentId);
    assert.equal((await ayse('PUT', `/admin/users/${other.id}`, body)).status, 403);
  });

  test('dersi olan akademisyen silinemez', async () => {
    const id = (await ayse('GET', '/me')).body.user.id;
    const r = await admin('DELETE', `/admin/users/${id}`);
    assert.equal(r.status, 400);
    assert.match(r.body.error, /Veri Yapıları/);
  });
});

describe('toplantılar', () => {
  test('düzenleyen otomatik katılımcıdır, diğerleri bekliyor görünür', async () => {
    const { meeting } = (await newMeeting(ayse)).body;
    assert.equal(meeting.myStatus, 'katiliyor');
    assert.equal(meeting.attendingCount, 1);
    assert.equal(meeting.time, '10:00');
    assert.equal(meeting.date, tomorrow());
    assert.equal(meeting.pendingCount, meeting.attendees.length - 1);
  });

  test('katılım bildirimi eklenir ve güncellenir', async () => {
    const { meeting } = (await newMeeting(ayse)).body;
    await murat('POST', `/meetings/${meeting.id}/rsvp`, { status: 'katiliyor' });
    const r = await murat('POST', `/meetings/${meeting.id}/rsvp`, { status: 'mazeretli', note: 'Ders var' });
    assert.equal(r.body.meeting.myStatus, 'mazeretli');
    assert.equal(r.body.meeting.myNote, 'Ders var');
    assert.equal(r.body.meeting.attendingCount, 1);
    assert.equal((await murat('POST', `/meetings/${meeting.id}/rsvp`, { status: 'belki' })).status, 400);
    assert.equal((await murat('POST', '/meetings/yok/rsvp', { status: 'katiliyor' })).status, 404);
  });

  test('tutanağı ve toplantıyı yalnızca düzenleyen veya yönetici değiştirir', async () => {
    const { meeting } = (await newMeeting(ayse)).body;
    assert.equal((await murat('PUT', `/meetings/${meeting.id}/decisions`, { decisions: 'x' })).status, 403);
    assert.equal((await murat('DELETE', `/meetings/${meeting.id}`)).status, 403);
    assert.equal((await ayse('PUT', `/meetings/${meeting.id}/decisions`, { decisions: 'Karar' })).body.meeting.decisions, 'Karar');
    assert.equal((await admin('DELETE', `/meetings/${meeting.id}`)).status, 200);
  });
});

describe('görevler', () => {
  test('görevin durumunu atanan kişi değiştirir', async () => {
    const id = (await ayse('GET', '/me')).body.user.id;
    const { task } = (await newTask(admin, id, { priority: 'acil' })).body;
    assert.equal(task.status, 'bekliyor');
    assert.equal(task.priority, 'acil');
    assert.equal(task.assigneeName, 'Dr. Öğr. Üyesi Ayşe Yılmaz');
    assert.equal((await murat('PUT', `/tasks/${task.id}/status`, { status: 'devam' })).status, 403);
    assert.equal((await ayse('PUT', `/tasks/${task.id}/status`, { status: 'bitti' })).status, 400);
    assert.equal((await ayse('PUT', `/tasks/${task.id}/status`, { status: 'tamamlandi' })).body.task.status, 'tamamlandi');
    const list = (await admin('GET', '/tasks')).body.tasks;
    assert.equal(list.at(-1).status, 'tamamlandi');
  });

  test('görevi yalnızca oluşturan veya yönetici siler', async () => {
    const id = (await ayse('GET', '/me')).body.user.id;
    const { task } = (await newTask(murat, id)).body;
    assert.equal((await ayse('DELETE', `/tasks/${task.id}`)).status, 403);
    assert.equal((await murat('DELETE', `/tasks/${task.id}`)).status, 200);
  });

  test('olmayan kişiye görev atanamaz', async () => {
    assert.equal((await newTask(admin, 'yok')).status, 400);
  });

  test('son tarih boş bırakılabilir', async () => {
    const id = (await ayse('GET', '/me')).body.user.id;
    const r = await newTask(admin, id, { dueDate: '' });
    assert.equal(r.status, 200);
    assert.equal(r.body.task.dueDate, '');
  });
});

describe('dersler', () => {
  test('ders eklemeyi yalnızca yönetici yapar, kredi sınırlanır', async () => {
    const c = await findCourse('BST201');
    const body = { name: 'Yeni Ders', code: 'YD1', departmentId: c.departmentId, teacherId: c.teacherId, credits: 99 };
    assert.equal((await ayse('POST', '/courses', body)).status, 403);
    const r = await admin('POST', '/courses', body);
    assert.equal(r.body.course.credits, 15);
    assert.equal(r.body.course.ects, 5);
    assert.equal(r.body.course.term, 'Güz');
    assert.equal((await admin('POST', '/courses', { ...body, teacherId: 'yok' })).status, 400);
    await admin('DELETE', `/courses/${r.body.course.id}`);
  });

  test('akademisyen kendi dersinin yalnızca program bilgisini değiştirir', async () => {
    const mine = await findCourse('BST201');
    const other = await findCourse('BST204');
    const r = await ayse('PUT', `/courses/${mine.id}`, { name: 'Değişmemeli', room: 'Amfi-9' });
    assert.equal(r.body.course.room, 'Amfi-9');
    assert.equal(r.body.course.name, mine.name);
    assert.equal((await ayse('PUT', `/courses/${other.id}`, { room: 'X' })).status, 403);
  });

  test('mine=1 yalnızca kendi derslerini getirir', async () => {
    const list = (await ayse('GET', '/courses?mine=1')).body.courses;
    assert.deepEqual(list.map((c) => c.code), ['BST201']);
  });

  test('ders silinince sınavları da silinir', async () => {
    const base = await findCourse('BST201');
    const { course } = (await admin('POST', '/courses', { name: 'Geçici', code: 'GC1', departmentId: base.departmentId, teacherId: base.teacherId })).body;
    const { exam } = (await admin('POST', '/exams', { courseId: course.id, date: tomorrow(), time: '09:00', room: 'A' })).body;
    await admin('DELETE', `/courses/${course.id}`);
    const exams = (await admin('GET', '/exams')).body.exams;
    assert.equal(exams.some((e) => e.id === exam.id), false);
  });
});

describe('sınavlar', () => {
  test('sınav ders ve gözetmen bilgisiyle döner', async () => {
    const e = (await ayse('GET', '/exams')).body.exams.find((x) => x.courseCode === 'BST204');
    assert.equal(e.courseTeacherName, 'Öğr. Gör. Murat Agit Çınar');
    assert.equal(e.observerName, 'Dr. Öğr. Üyesi Ayşe Yılmaz');
    assert.equal(e.time, '10:30');
  });

  test('olmayan derse sınav eklenemez', async () => {
    assert.equal((await ayse('POST', '/exams', { courseId: 'yok', date: tomorrow(), time: '09:00', room: 'A' })).status, 400);
  });
});

describe('duyurular', () => {
  test('okundu bilgisi kişiye özeldir ve bir kez sayılır', async () => {
    const { announcement } = (await ayse('POST', '/announcements', { title: 'Duyuru', body: 'Metin' })).body;
    assert.equal(announcement.isRead, true);
    const get = async (c) => (await c('GET', '/announcements')).body.announcements.find((a) => a.id === announcement.id);
    assert.equal((await get(murat)).isRead, false);
    await murat('POST', `/announcements/${announcement.id}/read`);
    await murat('POST', `/announcements/${announcement.id}/read`);
    assert.equal((await get(murat)).isRead, true);
    assert.equal((await get(murat)).readCount, 2);
  });

  test('sabitlenen duyuru önce gelir, silmeyi yazan yapar', async () => {
    const { announcement } = (await ayse('POST', '/announcements', { title: 'Yeni', body: 'Metin' })).body;
    assert.equal((await ayse('GET', '/announcements')).body.announcements[0].pinned, true);
    assert.equal((await murat('DELETE', `/announcements/${announcement.id}`)).status, 403);
    assert.equal((await ayse('DELETE', `/announcements/${announcement.id}`)).status, 200);
  });
});

describe('lounge', () => {
  test('gönderi, yanıt ve silme yetkileri', async () => {
    const { post } = (await ayse('POST', '/lounge', { body: 'Merhaba' })).body;
    const withReply = (await murat('POST', `/lounge/${post.id}/replies`, { body: 'Selam' })).body.post;
    assert.equal(withReply.replies[0].authorName, 'Öğr. Gör. Murat Agit Çınar');
    assert.equal((await ayse('DELETE', `/lounge/${post.id}/replies/${withReply.replies[0].id}`)).status, 403);
    assert.equal((await murat('DELETE', `/lounge/${post.id}`)).status, 403);
    assert.equal((await murat('DELETE', `/lounge/${post.id}/replies/${withReply.replies[0].id}`)).status, 200);
    assert.equal((await ayse('DELETE', `/lounge/${post.id}`)).status, 200);
    const lounge = (await ayse('GET', '/lounge')).body;
    assert.equal(lounge.posts.some((p) => p.id === post.id), false);
    assert.equal(lounge.staff.length >= 3, true);
  });
});

test('kenar çubuğu özeti sayıları ve yaklaşan kayıtları verir', async () => {
  const p = (await murat('GET', '/sidebar-pulse')).body;
  assert.equal(p.stats.departmentCount, 1);
  assert.equal(p.stats.teacherCount, 2);
  assert.equal(p.stats.courseCount, 2);
  assert.equal(p.upcomingMeetings.length > 0, true);
  assert.equal(p.upcomingExams[0].courseCode, 'BST204');
  assert.equal(p.myActiveTasks.every((t) => t.status !== 'tamamlandi'), true);
  assert.equal(p.recentAnnouncements[0].pinned, true);
});

test('olmayan API yolu 404, diğer yollar arayüzü döndürür', async () => {
  assert.equal((await request(server.url, 'GET', '/yok')).status, 404);
  const html = await (await fetch(`${server.url}/toplantilar`)).text();
  assert.match(html, /<!DOCTYPE html>/i);
});
