// Hata türleri, girdi doğrulama ve route sarmalayıcısı.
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

function dateStr(v, name, { required = false } = {}) {
  v = str(v, 20, name, { required });
  if (!v) return null;
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw bad(`${name} geçersiz`);
  return v;
}

function timeStr(v, name) {
  v = str(v, 20, name, { required: true });
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw bad(`${name} geçersiz`);
  return v;
}

function intBetween(v, min, max, fallback) {
  return Math.max(min, Math.min(max, parseInt(v, 10) || fallback));
}

// Veritabanı kısıtları ihlal edilince kullanıcıya gösterilecek mesajlar.
const CONSTRAINT_MESSAGES = {
  users_email_key: 'Bu e-posta zaten kayıtlı',
  users_title_fkey: 'Geçersiz akademik unvan',
  courses_teacher_id_fkey: 'Öğretim elemanı bulunamadı',
  tasks_assignee_id_fkey: 'Sorumlu öğretim elemanı bulunamadı',
  exams_course_id_fkey: 'Ders bulunamadı',
  exams_observer_id_fkey: 'Gözetmen bulunamadı',
};

function toHttpError(e) {
  if (e instanceof HttpError) return e;
  if (e.code === '23503' || e.code === '23505') {
    if (e.constraint?.endsWith('_department_id_fkey')) return bad('Bölüm bulunamadı');
    return bad(CONSTRAINT_MESSAGES[e.constraint] || 'Bağlı kayıt bulunamadı');
  }
  console.error(e);
  return new HttpError(500, 'Sunucu hatası');
}

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => {
  const err = toHttpError(e);
  res.status(err.status).json({ error: err.message });
});

module.exports = { HttpError, bad, forbidden, notFound, str, dateStr, timeStr, intBetween, wrap };
