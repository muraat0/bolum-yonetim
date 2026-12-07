// Bölüm Yönetim Sistemi — Akademik Kurul, Toplantı, Duyuru, Komisyon Görevleri, Ders Yükü ve Sınav Koordinasyon Portalı
require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const { data, save, id } = require('./db');
const { hashPassword, verifyPassword } = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

/* ───────────── Akademik Unvanlar & Yardımcılar ───────────── */

const ACADEMIC_TITLES = {
  'Araştırma Görevlisi': 'Arş. Gör.',
  'Öğretim Görevlisi': 'Öğr. Gör.',
  'Dr. Öğretim Üyesi': 'Dr. Öğr. Üyesi',
  'Doçent': 'Doç. Dr.',
  'Profesör': 'Prof. Dr.',
};

function formatDisplayName(u) {
  if (!u) return null;
  if (u.role === 'teacher' && u.title && ACADEMIC_TITLES[u.title]) {
    const abbr = ACADEMIC_TITLES[u.title];
    if (u.name.startsWith(abbr)) return u.name;
    return `${abbr} ${u.name}`;
  }
  return u.name;
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (m) => new HttpError(400, m);
const forbidden = (m = 'Bu işlem için yetkiniz yok') => new HttpError(403, m);
const notFound = (m = 'Kayıt bulunamadı') => new HttpError(404, m);

function str(v, max, name, { required = false } = {}) {
  v = typeof v === 'string' ? v.trim() : '';
  if (required && !v) throw bad(`${name} boş olamaz`);
  if (v.length > max) throw bad(`${name} en fazla ${max} karakter olabilir`);
  return v;
}

function wrap(fn) {
  return (req, res) => {
    Promise.resolve(fn(req, res)).catch((e) => {
      if (e instanceof HttpError) return res.status(e.status).json({ error: e.message });
      console.error(e);
      res.status(500).json({ error: 'Sunucu hatası' });
    });
  };
}

/* ───────────── Kalıcı Oturum Yönetimi ───────────── */

const COOKIE = 'byid';
const SESSION_DAYS = 14;

function parseCookies(req) {
  const h = req.headers.cookie;
  const out = {};
  if (!h) return out;
  h.split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

app.use((req, res, next) => {
  if (!data.authSessions) data.authSessions = {};
  const sid = parseCookies(req)[COOKIE];
  const sess = sid ? data.authSessions[sid] : null;
  if (sess && sess.expiresAt > Date.now()) {
    req.userId = sess.userId;
    req.user = data.users.find((u) => u.id === req.userId && (u.role === 'admin' || u.role === 'teacher')) || null;
  } else {
    if (sid && sess) {
      delete data.authSessions[sid];
      save();
    }
    req.userId = null;
    req.user = null;
  }
  next();
});

function setSessionCookie(res, sid) {
  const secure = process.env.TRUST_PROXY ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${sid}; HttpOnly; Path=/; Max-Age=${SESSION_DAYS * 86400}; SameSite=Lax${secure}`);
}

function requireAuth(req) {
  if (!req.user) throw new HttpError(401, 'Oturum açmanız gerekiyor');
  return req.user;
}

function requireRole(req, ...roles) {
  const u = requireAuth(req);
  if (!roles.includes(u.role)) throw forbidden();
  return u;
}

function publicUser(u) {
  const dep = u.departmentId ? data.departments.find((d) => d.id === u.departmentId) : null;
  const myCourses = data.courses.filter((c) => c.teacherId === u.id);
  const totalEcts = myCourses.reduce((sum, c) => sum + (Number(c.ects) || 0), 0);
  const totalCredits = myCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
  return {
    id: u.id,
    role: u.role,
    name: formatDisplayName(u),
    rawName: u.name,
    title: u.title || null,
    email: u.email,
    office: u.office || '',
    phone: u.phone || '',
    expertise: u.expertise || '',
    departmentId: u.departmentId || null,
    departmentName: dep ? dep.name : null,
    courseCount: myCourses.length,
    totalEcts,
    totalCredits,
  };
}

/* ───────────── Giriş / Çıkış ───────────── */

app.post('/api/auth/login', wrap(async (req, res) => {
  const login = str(req.body.login, 190, 'Kurumsal E-posta', { required: true }).toLowerCase();
  const password = String(req.body.password || '');
  const user = data.users.find((u) =>
    (u.role === 'admin' || u.role === 'teacher') &&
    u.email && u.email.toLowerCase() === login
  );
  if (!user || !verifyPassword(password, user.password)) {
    throw bad('Kurumsal e-posta adresi veya şifre hatalı');
  }
  const sid = crypto.randomBytes(24).toString('base64url');
  if (!data.authSessions) data.authSessions = {};
  data.authSessions[sid] = {
    userId: user.id,
    expiresAt: Date.now() + SESSION_DAYS * 86400000,
  };
  save();
  setSessionCookie(res, sid);
  res.json({ user: publicUser(user) });
}));

app.post('/api/auth/logout', wrap(async (req, res) => {
  const sid = parseCookies(req)[COOKIE];
  if (sid && data.authSessions && data.authSessions[sid]) {
    delete data.authSessions[sid];
    save();
  }
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Path=/; Max-Age=0`);
  res.json({ ok: true });
}));

app.get('/api/me', wrap(async (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
}));

/* ───────────── Sağ Kenar Çubuğu & Canlı Bildirim Özeti (Pulse) ───────────── */

app.get('/api/sidebar-pulse', wrap(async (req, res) => {
  const u = requireAuth(req);
  const todayIso = new Date().toISOString().slice(0, 10);

  if (!data.meetings) data.meetings = [];
  if (!data.announcements) data.announcements = [];
  if (!data.tasks) data.tasks = [];
  if (!data.exams) data.exams = [];

  const allMeetings = data.meetings
    .filter((m) => !m.departmentId || !u.departmentId || m.departmentId === u.departmentId || u.role === 'admin')
    .map((m) => meetingView(m, u.id));

  const upcomingMeetings = allMeetings
    .filter((m) => m.date >= todayIso)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));

  const pendingRsvpCount = upcomingMeetings.filter((m) => m.myStatus === 'bekliyor').length;

  const recentAnnouncements = data.announcements
    .slice()
    .sort((a, b) => (Number(!!b.pinned) - Number(!!a.pinned)) || (b.createdAt - a.createdAt))
    .slice(0, 5)
    .map((a) => announcementView(a, u.id));

  const unreadAnnCount = data.announcements.filter((a) => !(a.readBy || []).includes(u.id)).length;

  const myActiveTasks = data.tasks
    .filter((t) => (u.role === 'admin' || t.assigneeId === u.id) && t.status !== 'tamamlandi')
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
    .slice(0, 5)
    .map(taskView);

  const upcomingExams = data.exams
    .filter((ex) => ex.date >= todayIso)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
    .slice(0, 4)
    .map(examView);

  res.json({
    upcomingMeetings: upcomingMeetings.slice(0, 5),
    pendingRsvpCount,
    recentAnnouncements,
    unreadAnnCount,
    myActiveTasks,
    upcomingExams,
    stats: {
      departmentCount: data.departments.length,
      teacherCount: data.users.filter((x) => x.role === 'teacher').length,
      courseCount: data.courses.length,
      upcomingMeetingCount: upcomingMeetings.length,
      openTaskCount: data.tasks.filter((t) => t.status !== 'tamamlandi').length,
    }
  });
}));

/* ───────────── Bölümler ───────────── */

app.get('/api/departments', wrap(async (req, res) => {
  requireAuth(req);
  const list = data.departments.map((d) => ({
    ...d,
    teacherCount: data.users.filter((u) => u.role === 'teacher' && u.departmentId === d.id).length,
    courseCount: data.courses.filter((c) => c.departmentId === d.id).length,
  }));
  res.json({ departments: list });
}));

app.post('/api/departments', wrap(async (req, res) => {
  requireRole(req, 'admin');
  const name = str(req.body.name, 120, 'Bölüm adı', { required: true });
  const code = str(req.body.code, 20, 'Bölüm kodu');
  const dep = { id: id(), name, code, createdAt: Date.now() };
  data.departments.push(dep);
  save();
  res.json({ department: dep });
}));

app.delete('/api/departments/:id', wrap(async (req, res) => {
  requireRole(req, 'admin');
  const depId = req.params.id;
  const idx = data.departments.findIndex((d) => d.id === depId);
  if (idx === -1) throw notFound();

  if (data.courses.some((c) => c.departmentId === depId)) {
    throw bad('Bu bölüme bağlı aktif dersler var. Önce dersleri silmeli veya başka bölüme aktarmalısınız.');
  }
  if (data.users.some((u) => u.role === 'teacher' && u.departmentId === depId)) {
    throw bad('Bu bölüme kayıtlı öğretim elemanları var. Önce hocaların bölümünü değiştirmelisiniz.');
  }

  data.departments.splice(idx, 1);
  save();
  res.json({ ok: true });
}));

/* ───────────── Akademik Kadro (Hocalar) Yönetimi ───────────── */

app.get('/api/faculty', wrap(async (req, res) => {
  requireAuth(req);
  const teachers = data.users
    .filter((u) => u.role === 'teacher' || u.role === 'admin')
    .map(publicUser);
  res.json({ faculty: teachers });
}));

app.get('/api/admin/users', wrap(async (req, res) => {
  requireRole(req, 'admin');
  const list = data.users.filter((u) => u.role === 'teacher').map(publicUser);
  res.json({ users: list });
}));

app.post('/api/admin/users', wrap(async (req, res) => {
  requireRole(req, 'admin');
  const name = str(req.body.name, 120, 'Ad soyad', { required: true });
  const email = str(req.body.email, 190, 'E-posta', { required: true }).toLowerCase();
  const password = String(req.body.password || '');
  if (password.length < 4) throw bad('Şifre en az 4 karakter olmalı');
  if (data.users.some((u) => u.email && u.email.toLowerCase() === email)) throw bad('Bu e-posta zaten kayıtlı');

  const departmentId = str(req.body.departmentId, 60, 'Bölüm');
  const title = str(req.body.title, 60, 'Akademik Unvan');
  if (title && !ACADEMIC_TITLES[title]) throw bad('Geçersiz akademik unvan');
  const office = str(req.body.office, 60, 'Ofis / Oda No');
  const phone = str(req.body.phone, 40, 'Dahili / Telefon');
  const expertise = str(req.body.expertise, 200, 'Uzmanlık / Çalışma Alanı');

  const user = {
    id: id(),
    role: 'teacher',
    name,
    title: title || 'Öğretim Görevlisi',
    email,
    password: hashPassword(password),
    departmentId: departmentId || null,
    office,
    phone,
    expertise,
    createdAt: Date.now(),
  };
  data.users.push(user);
  save();
  res.json({ user: publicUser(user) });
}));

app.put('/api/admin/users/:id', wrap(async (req, res) => {
  const current = requireAuth(req);
  const user = data.users.find((u) => u.id === req.params.id);
  if (!user) throw notFound('Öğretim elemanı bulunamadı');
  if (current.role !== 'admin' && current.id !== user.id) throw forbidden();

  const name = str(req.body.name, 120, 'Ad soyad', { required: true });
  const email = str(req.body.email, 190, 'E-posta', { required: true }).toLowerCase();
  if (data.users.some((u) => u.id !== user.id && u.email && u.email.toLowerCase() === email)) {
    throw bad('Bu e-posta başka bir akademisyende kayıtlı');
  }

  if (user.role === 'teacher') {
    const title = str(req.body.title, 60, 'Akademik Unvan');
    if (title && !ACADEMIC_TITLES[title]) throw bad('Geçersiz akademik unvan');
    user.title = title || null;
  }

  if (current.role === 'admin' && req.body.departmentId !== undefined) {
    user.departmentId = str(req.body.departmentId, 60, 'Bölüm') || null;
  }

  user.name = name;
  user.email = email;
  user.office = str(req.body.office, 60, 'Ofis / Oda No');
  user.phone = str(req.body.phone, 40, 'Dahili / Telefon');
  user.expertise = str(req.body.expertise, 200, 'Uzmanlık Alanı');

  const newPass = String(req.body.password || '').trim();
  if (newPass) {
    if (newPass.length < 4) throw bad('Yeni şifre en az 4 karakter olmalı');
    user.password = hashPassword(newPass);
  }

  save();
  res.json({ user: publicUser(user) });
}));

app.delete('/api/admin/users/:id', wrap(async (req, res) => {
  requireRole(req, 'admin');
  const uid = req.params.id;
  const idx = data.users.findIndex((u) => u.id === uid && u.role === 'teacher');
  if (idx === -1) throw notFound();

  const assignedCourses = data.courses.filter((c) => c.teacherId === uid);
  if (assignedCourses.length > 0) {
    throw bad(`Bu öğretim elemanına atanmış ${assignedCourses.length} ders bulunuyor (${assignedCourses.map((c) => c.name).join(', ')}). Silmeden önce dersleri başka bir akademisyene atamalısınız.`);
  }

  data.users.splice(idx, 1);
  save();
  res.json({ ok: true });
}));

/* ───────────── Toplantı & Akademik Kurul Yönetimi ───────────── */

function meetingView(m, viewerId) {
  const dep = m.departmentId ? data.departments.find((d) => d.id === m.departmentId) : null;
  const organizer = data.users.find((u) => u.id === m.organizerId);
  const staff = data.users.filter((u) =>
    (u.role === 'teacher' || u.role === 'admin') &&
    (!m.departmentId || !u.departmentId || u.departmentId === m.departmentId || u.role === 'admin')
  );

  const attendees = staff.map((st) => {
    const rec = (m.attendees || []).find((a) => a.userId === st.id);
    return {
      userId: st.id,
      name: formatDisplayName(st),
      role: st.role,
      status: rec ? rec.status : 'bekliyor',
      note: rec ? rec.note : '',
      updatedAt: rec ? rec.updatedAt : null,
    };
  });

  const myRec = attendees.find((a) => a.userId === viewerId);
  return {
    id: m.id,
    title: m.title,
    departmentId: m.departmentId || null,
    departmentName: dep ? dep.name : 'Tüm Bölüm / Fakülte Geneli',
    date: m.date,
    time: m.time || '14:00',
    location: m.location || 'Bölüm Toplantı Salonu',
    type: m.type || 'Bölüm Kurulu',
    agenda: m.agenda || '',
    decisions: m.decisions || '',
    organizerId: m.organizerId,
    organizerName: organizer ? formatDisplayName(organizer) : 'Bölüm Başkanlığı',
    attendees,
    attendingCount: attendees.filter((a) => a.status === 'katiliyor').length,
    excusedCount: attendees.filter((a) => a.status === 'mazeretli').length,
    pendingCount: attendees.filter((a) => a.status === 'bekliyor').length,
    myStatus: myRec ? myRec.status : 'bekliyor',
    myNote: myRec ? myRec.note : '',
    createdAt: m.createdAt,
  };
}

app.get('/api/meetings', wrap(async (req, res) => {
  const u = requireAuth(req);
  if (!data.meetings) data.meetings = [];
  const list = data.meetings
    .slice()
    .sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')))
    .map((m) => meetingView(m, u.id));
  res.json({ meetings: list });
}));

app.post('/api/meetings', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  if (!data.meetings) data.meetings = [];
  const title = str(req.body.title, 160, 'Toplantı başlığı', { required: true });
  const date = str(req.body.date, 20, 'Tarih', { required: true });
  const time = str(req.body.time, 20, 'Saat', { required: true });
  const location = str(req.body.location, 160, 'Toplantı yeri / bağlantı', { required: true });
  const type = str(req.body.type, 60, 'Toplantı türü') || 'Bölüm Kurulu';
  const departmentId = str(req.body.departmentId, 60, 'Bölüm') || null;
  const agenda = str(req.body.agenda, 4000, 'Gündem maddeleri', { required: true });
  const decisions = str(req.body.decisions, 6000, 'Toplantı kararları');

  const meeting = {
    id: id(),
    title,
    departmentId,
    date,
    time,
    location,
    type,
    agenda,
    decisions,
    organizerId: u.id,
    attendees: [{ userId: u.id, status: 'katiliyor', note: 'Toplantı Düzenleyicisi', updatedAt: Date.now() }],
    createdAt: Date.now(),
  };
  data.meetings.push(meeting);
  save();
  res.json({ meeting: meetingView(meeting, u.id) });
}));

app.post('/api/meetings/:id/rsvp', wrap(async (req, res) => {
  const u = requireAuth(req);
  if (!data.meetings) data.meetings = [];
  const m = data.meetings.find((x) => x.id === req.params.id);
  if (!m) throw notFound('Toplantı bulunamadı');
  const status = req.body.status;
  if (!['katiliyor', 'mazeretli', 'bekliyor'].includes(status)) throw bad('Geçersiz katılım durumu');
  const note = str(req.body.note, 300, 'Mazeret / Not');

  if (!m.attendees) m.attendees = [];
  const existing = m.attendees.find((a) => a.userId === u.id);
  if (existing) {
    existing.status = status;
    existing.note = note;
    existing.updatedAt = Date.now();
  } else {
    m.attendees.push({ userId: u.id, status, note, updatedAt: Date.now() });
  }
  save();
  res.json({ meeting: meetingView(m, u.id) });
}));

app.put('/api/meetings/:id/decisions', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  const m = (data.meetings || []).find((x) => x.id === req.params.id);
  if (!m) throw notFound('Toplantı bulunamadı');
  if (u.role !== 'admin' && m.organizerId !== u.id) throw forbidden('Sadece bölüm yöneticisi veya toplantıyı oluşturan akademisyen tutanak güncelleyebilir');
  m.decisions = str(req.body.decisions, 6000, 'Karar özeti / Tutanak');
  save();
  res.json({ meeting: meetingView(m, u.id) });
}));

app.delete('/api/meetings/:id', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  if (!data.meetings) data.meetings = [];
  const idx = data.meetings.findIndex((x) => x.id === req.params.id);
  if (idx === -1) throw notFound();
  if (u.role !== 'admin' && data.meetings[idx].organizerId !== u.id) throw forbidden();
  data.meetings.splice(idx, 1);
  save();
  res.json({ ok: true });
}));

/* ───────────── Akademik Komisyonlar & İdari Görevler ───────────── */

function taskView(t) {
  const assignee = data.users.find((u) => u.id === t.assigneeId);
  const creator = data.users.find((u) => u.id === t.createdBy);
  const dep = t.departmentId ? data.departments.find((d) => d.id === t.departmentId) : null;
  return {
    ...t,
    assigneeName: assignee ? formatDisplayName(assignee) : 'Atanmadı',
    creatorName: creator ? formatDisplayName(creator) : 'Bölüm Başkanlığı',
    departmentName: dep ? dep.name : null,
  };
}

app.get('/api/tasks', wrap(async (req, res) => {
  requireAuth(req);
  if (!data.tasks) data.tasks = [];
  const list = data.tasks
    .slice()
    .sort((a, b) => {
      if (a.status === 'tamamlandi' && b.status !== 'tamamlandi') return 1;
      if (a.status !== 'tamamlandi' && b.status === 'tamamlandi') return -1;
      return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    })
    .map(taskView);
  res.json({ tasks: list });
}));

app.post('/api/tasks', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  if (!data.tasks) data.tasks = [];
  const title = str(req.body.title, 160, 'Görev / Komisyon başlığı', { required: true });
  const description = str(req.body.description, 2000, 'Açıklama');
  const category = str(req.body.category, 60, 'Kategori') || 'Komisyon';
  const assigneeId = str(req.body.assigneeId, 60, 'Sorumlu Öğretim Elemanı', { required: true });
  const dueDate = str(req.body.dueDate, 20, 'Son Tarih');
  const priority = ['normal', 'yuksek', 'acil'].includes(req.body.priority) ? req.body.priority : 'normal';

  const assignee = data.users.find((x) => x.id === assigneeId);
  if (!assignee) throw bad('Sorumlu öğretim elemanı bulunamadı');

  const task = {
    id: id(),
    title,
    description,
    category,
    assigneeId,
    departmentId: assignee.departmentId || null,
    dueDate,
    priority,
    status: 'bekliyor',
    createdBy: u.id,
    createdAt: Date.now(),
  };
  data.tasks.push(task);
  save();
  res.json({ task: taskView(task) });
}));

app.put('/api/tasks/:id/status', wrap(async (req, res) => {
  const u = requireAuth(req);
  if (!data.tasks) data.tasks = [];
  const task = data.tasks.find((t) => t.id === req.params.id);
  if (!task) throw notFound();
  if (u.role !== 'admin' && task.assigneeId !== u.id && task.createdBy !== u.id) throw forbidden();
  const status = req.body.status;
  if (!['bekliyor', 'devam', 'tamamlandi'].includes(status)) throw bad('Geçersiz görev durumu');
  task.status = status;
  save();
  res.json({ task: taskView(task) });
}));

app.delete('/api/tasks/:id', wrap(async (req, res) => {
  const u = requireAuth(req);
  if (!data.tasks) data.tasks = [];
  const idx = data.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) throw notFound();
  if (u.role !== 'admin' && data.tasks[idx].createdBy !== u.id) throw forbidden();
  data.tasks.splice(idx, 1);
  save();
  res.json({ ok: true });
}));

/* ───────────── Ders Kataloğu, Müfredat ve Akademik Yük ───────────── */

function courseView(c) {
  const teacher = data.users.find((u) => u.id === c.teacherId);
  const dep = data.departments.find((d) => d.id === c.departmentId);
  return {
    ...c,
    credits: Number(c.credits) || 3,
    ects: Number(c.ects) || 5,
    term: c.term || 'Güz',
    schedule: c.schedule || '',
    room: c.room || '',
    syllabus: c.syllabus || '',
    teacherName: teacher ? formatDisplayName(teacher) : null,
    departmentName: dep ? dep.name : null,
  };
}

app.get('/api/courses', wrap(async (req, res) => {
  const u = requireAuth(req);
  const onlyMine = req.query.mine === '1';
  const list = (onlyMine && u.role === 'teacher')
    ? data.courses.filter((c) => c.teacherId === u.id)
    : data.courses;
  res.json({ courses: list.map(courseView) });
}));

app.post('/api/courses', wrap(async (req, res) => {
  requireRole(req, 'admin');
  const name = str(req.body.name, 150, 'Ders adı', { required: true });
  const code = str(req.body.code, 30, 'Ders kodu', { required: true });
  const departmentId = str(req.body.departmentId, 60, 'Bölüm', { required: true });
  const teacherId = str(req.body.teacherId, 60, 'Sorumlu Öğretim Elemanı', { required: true });
  const term = str(req.body.term, 40, 'Dönem') || 'Güz';
  const credits = Math.max(1, Math.min(15, parseInt(req.body.credits, 10) || 3));
  const ects = Math.max(1, Math.min(30, parseInt(req.body.ects, 10) || 5));
  const schedule = str(req.body.schedule, 120, 'Ders Günü ve Saati');
  const room = str(req.body.room, 80, 'Derslik / Amfi');
  const syllabus = str(req.body.syllabus, 5000, 'Ders İçeriği / Haftalık Müfredat Özeti');

  if (!data.departments.some((d) => d.id === departmentId)) throw bad('Bölüm bulunamadı');
  const teacher = data.users.find((u) => u.id === teacherId && u.role === 'teacher');
  if (!teacher) throw bad('Öğretim elemanı bulunamadı');

  const course = {
    id: id(), name, code, departmentId, teacherId,
    term, credits, ects, schedule, room, syllabus,
    createdAt: Date.now(),
  };
  data.courses.push(course);
  save();
  res.json({ course: courseView(course) });
}));

app.put('/api/courses/:id', wrap(async (req, res) => {
  const u = requireAuth(req);
  const course = data.courses.find((c) => c.id === req.params.id);
  if (!course) throw notFound('Ders bulunamadı');
  if (u.role !== 'admin' && course.teacherId !== u.id) throw forbidden();

  if (u.role === 'admin') {
    if (req.body.name) course.name = str(req.body.name, 150, 'Ders adı', { required: true });
    if (req.body.code) course.code = str(req.body.code, 30, 'Ders kodu', { required: true });
    if (req.body.teacherId) course.teacherId = str(req.body.teacherId, 60, 'Öğretim Elemanı', { required: true });
    if (req.body.departmentId) course.departmentId = str(req.body.departmentId, 60, 'Bölüm', { required: true });
    if (req.body.term) course.term = str(req.body.term, 40, 'Dönem');
    if (req.body.credits !== undefined) course.credits = Math.max(1, Math.min(15, parseInt(req.body.credits, 10) || 3));
    if (req.body.ects !== undefined) course.ects = Math.max(1, Math.min(30, parseInt(req.body.ects, 10) || 5));
  }
  if (req.body.schedule !== undefined) course.schedule = str(req.body.schedule, 120, 'Ders Günü ve Saati');
  if (req.body.room !== undefined) course.room = str(req.body.room, 80, 'Derslik / Amfi');
  if (req.body.syllabus !== undefined) course.syllabus = str(req.body.syllabus, 5000, 'Haftalık Müfredat ve Ders Notu');

  save();
  res.json({ course: courseView(course) });
}));

app.delete('/api/courses/:id', wrap(async (req, res) => {
  requireRole(req, 'admin');
  const idx = data.courses.findIndex((c) => c.id === req.params.id);
  if (idx === -1) throw notFound();
  const cid = req.params.id;
  data.courses.splice(idx, 1);
  if (data.exams) data.exams = data.exams.filter((ex) => ex.courseId !== cid);
  save();
  res.json({ ok: true });
}));

/* ───────────── Sınav & Gözetmenlik Takvimi ───────────── */

function examView(ex) {
  const course = data.courses.find((c) => c.id === ex.courseId);
  const teacher = course ? data.users.find((u) => u.id === course.teacherId) : null;
  const observer = ex.observerId ? data.users.find((u) => u.id === ex.observerId) : null;
  return {
    ...ex,
    courseName: course ? course.name : 'Silinmiş Ders',
    courseCode: course ? course.code : '',
    courseTeacherName: teacher ? formatDisplayName(teacher) : '-',
    observerName: observer ? formatDisplayName(observer) : 'Atanmadı',
  };
}

app.get('/api/exams', wrap(async (req, res) => {
  requireAuth(req);
  if (!data.exams) data.exams = [];
  const list = data.exams
    .slice()
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
    .map(examView);
  res.json({ exams: list });
}));

app.post('/api/exams', wrap(async (req, res) => {
  requireRole(req, 'admin', 'teacher');
  if (!data.exams) data.exams = [];
  const courseId = str(req.body.courseId, 60, 'Ders', { required: true });
  const type = str(req.body.type, 40, 'Sınav Türü') || 'Vize Sınavı';
  const date = str(req.body.date, 20, 'Sınav Tarihi', { required: true });
  const time = str(req.body.time, 20, 'Sınav Saati', { required: true });
  const room = str(req.body.room, 80, 'Derslik / Amfi', { required: true });
  const observerId = str(req.body.observerId, 60, 'Gözetmen Hoca');
  const notes = str(req.body.notes, 500, 'Sınav Notu');

  if (!data.courses.some((c) => c.id === courseId)) throw bad('Ders bulunamadı');

  const exam = { id: id(), courseId, type, date, time, room, observerId: observerId || null, notes, createdAt: Date.now() };
  data.exams.push(exam);
  save();
  res.json({ exam: examView(exam) });
}));

app.delete('/api/exams/:id', wrap(async (req, res) => {
  requireRole(req, 'admin', 'teacher');
  if (!data.exams) data.exams = [];
  const idx = data.exams.findIndex((x) => x.id === req.params.id);
  if (idx === -1) throw notFound();
  data.exams.splice(idx, 1);
  save();
  res.json({ ok: true });
}));

/* ───────────── Bölüm İçi Akademik Duyurular ───────────── */

function announcementView(a, viewerId) {
  const dep = a.departmentId ? data.departments.find((d) => d.id === a.departmentId) : null;
  const author = data.users.find((u) => u.id === a.authorId);
  const readBy = Array.isArray(a.readBy) ? a.readBy : [];
  return {
    id: a.id,
    category: a.category || 'Resmi Yazı / Bölüm Duyurusu',
    departmentId: a.departmentId || null,
    departmentName: dep ? dep.name : 'Fakülte / Tüm Bölümler',
    title: a.title,
    body: a.body,
    pinned: !!a.pinned,
    authorId: a.authorId,
    authorName: author ? formatDisplayName(author) : a.authorName,
    readCount: readBy.length,
    isRead: viewerId ? readBy.includes(viewerId) : true,
    createdAt: a.createdAt,
  };
}

app.get('/api/announcements', wrap(async (req, res) => {
  const u = requireAuth(req);
  const list = (data.announcements || [])
    .slice()
    .sort((a, b) => (Number(!!b.pinned) - Number(!!a.pinned)) || (b.createdAt - a.createdAt))
    .map((a) => announcementView(a, u.id));
  res.json({ announcements: list });
}));

app.post('/api/announcements', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  const title = str(req.body.title, 150, 'Duyuru Başlığı', { required: true });
  const body = str(req.body.body, 4000, 'Duyuru İçeriği', { required: true });
  const category = str(req.body.category, 60, 'Kategori') || 'Bölüm Duyurusu';
  const departmentId = str(req.body.departmentId, 60, 'Bölüm') || null;
  const pinned = !!req.body.pinned;

  const ann = {
    id: id(),
    category,
    departmentId,
    title,
    body,
    pinned,
    authorId: u.id,
    authorName: formatDisplayName(u),
    readBy: [u.id],
    createdAt: Date.now(),
  };
  data.announcements.push(ann);
  save();
  res.json({ announcement: announcementView(ann, u.id) });
}));

app.post('/api/announcements/:id/read', wrap(async (req, res) => {
  const u = requireAuth(req);
  const ann = (data.announcements || []).find((a) => a.id === req.params.id);
  if (!ann) throw notFound();
  if (!Array.isArray(ann.readBy)) ann.readBy = [];
  if (!ann.readBy.includes(u.id)) {
    ann.readBy.push(u.id);
    save();
  }
  res.json({ ok: true, announcement: announcementView(ann, u.id) });
}));

app.delete('/api/announcements/:id', wrap(async (req, res) => {
  const u = requireAuth(req);
  const idx = data.announcements.findIndex((a) => a.id === req.params.id);
  if (idx === -1) throw notFound();
  const ann = data.announcements[idx];
  if (u.role !== 'admin' && ann.authorId !== u.id) throw forbidden();
  data.announcements.splice(idx, 1);
  save();
  res.json({ ok: true });
}));

/* ───────────── Öğretmenler Odası (Akademik Kulüp / Forum) ───────────── */

function loungePostView(p) {
  const author = data.users.find((u) => u.id === p.authorId);
  const dep = author && author.departmentId ? data.departments.find((d) => d.id === author.departmentId) : null;
  const replies = (p.replies || []).map((r) => {
    const rAuthor = data.users.find((u) => u.id === r.authorId);
    const rDep = rAuthor && rAuthor.departmentId ? data.departments.find((d) => d.id === rAuthor.departmentId) : null;
    return {
      id: r.id,
      authorId: r.authorId,
      authorName: rAuthor ? formatDisplayName(rAuthor) : 'Akademisyen',
      authorRole: rAuthor ? rAuthor.role : 'teacher',
      authorTitle: rAuthor ? rAuthor.title : null,
      departmentName: rDep ? rDep.name : null,
      body: r.body,
      createdAt: r.createdAt,
    };
  });
  return {
    id: p.id,
    authorId: p.authorId,
    authorName: author ? formatDisplayName(author) : 'Akademisyen',
    authorRole: author ? author.role : 'teacher',
    authorTitle: author ? author.title : null,
    departmentName: dep ? dep.name : null,
    body: p.body,
    createdAt: p.createdAt,
    replies,
  };
}

app.get('/api/lounge', wrap(async (req, res) => {
  requireRole(req, 'admin', 'teacher');
  if (!data.loungePosts) data.loungePosts = [];
  const posts = data.loungePosts
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(loungePostView);

  const staff = data.users
    .filter((u) => u.role === 'teacher' || u.role === 'admin')
    .map(publicUser);

  res.json({ posts, staff });
}));

app.post('/api/lounge', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  const body = str(req.body.body, 3000, 'Mesaj', { required: true });
  if (!data.loungePosts) data.loungePosts = [];
  const post = { id: id(), authorId: u.id, body, createdAt: Date.now(), replies: [] };
  data.loungePosts.push(post);
  save();
  res.json({ post: loungePostView(post) });
}));

app.post('/api/lounge/:id/replies', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  if (!data.loungePosts) data.loungePosts = [];
  const post = data.loungePosts.find((p) => p.id === req.params.id);
  if (!post) throw notFound('Mesaj bulunamadı');
  const body = str(req.body.body, 2000, 'Yanıt', { required: true });
  if (!post.replies) post.replies = [];
  post.replies.push({ id: id(), authorId: u.id, body, createdAt: Date.now() });
  save();
  res.json({ post: loungePostView(post) });
}));

app.delete('/api/lounge/:id', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  if (!data.loungePosts) data.loungePosts = [];
  const idx = data.loungePosts.findIndex((p) => p.id === req.params.id);
  if (idx === -1) throw notFound('Mesaj bulunamadı');
  if (u.role !== 'admin' && data.loungePosts[idx].authorId !== u.id) throw forbidden();
  data.loungePosts.splice(idx, 1);
  save();
  res.json({ ok: true });
}));

app.delete('/api/lounge/:postId/replies/:replyId', wrap(async (req, res) => {
  const u = requireRole(req, 'admin', 'teacher');
  if (!data.loungePosts) data.loungePosts = [];
  const post = data.loungePosts.find((p) => p.id === req.params.postId);
  if (!post || !post.replies) throw notFound('Mesaj bulunamadı');
  const rIdx = post.replies.findIndex((r) => r.id === req.params.replyId);
  if (rIdx === -1) throw notFound('Yanıt bulunamadı');
  if (u.role !== 'admin' && post.replies[rIdx].authorId !== u.id) throw forbidden();
  post.replies.splice(rIdx, 1);
  save();
  res.json({ ok: true });
}));

/* ───────────── SPA Fallback ───────────── */

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.use((req, res) => res.status(404).json({ error: 'Bulunamadı' }));

function lanAddress() {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const i of ifaces[name]) {
      if (i.family === 'IPv4' && !i.internal) return i.address;
    }
  }
  return null;
}

app.listen(PORT, () => {
  console.log(`Akademik Bölüm Yönetim Sistemi çalışıyor: http://localhost:${PORT}`);
  const lan = lanAddress();
  if (lan) console.log(`Yerel Ağ Erişimi: http://${lan}:${PORT}`);
});