const { Router } = require('express');
const { bad, forbidden, notFound, str, wrap } = require('../http');
const { hashPassword } = require('../auth');
const { requireAuth, requireAdmin } = require('../session');
const { id } = require('../db');

const USER_SQL = `
  SELECT s.id, s.role, s.display_name AS name, s.name AS "rawName", s.title, s.email, s.office, s.phone, s.expertise,
         s.department_id AS "departmentId", d.name AS "departmentName",
         c.n AS "courseCount", c.ects AS "totalEcts", c.credits AS "totalCredits"
  FROM staff s
  LEFT JOIN departments d ON d.id = s.department_id
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS n, coalesce(sum(ects), 0)::int AS ects, coalesce(sum(credits), 0)::int AS credits
    FROM courses WHERE teacher_id = s.id
  ) c`;

const listStaff = (db) => db.query(`${USER_SQL} ORDER BY s.created_at`, []);
const getUser = async (db, userId) => (await db.query(`${USER_SQL} WHERE s.id = $1`, [userId]))[0];

function checkPassword(password, label) {
  if (password.length < 4) throw bad(`${label} en az 4 karakter olmalı`);
  return hashPassword(password);
}

module.exports = (db) => {
  const r = Router();

  r.get('/faculty', wrap(async (req, res) => {
    requireAuth(req);
    res.json({ faculty: await listStaff(db) });
  }));

  r.get('/admin/users', wrap(async (req, res) => {
    requireAdmin(req);
    res.json({ users: (await listStaff(db)).filter((u) => u.role === 'teacher') });
  }));

  r.post('/admin/users', wrap(async (req, res) => {
    requireAdmin(req);
    const userId = id();
    await db.query(
      `INSERT INTO users (id, role, name, email, password, department_id, title, office, phone, expertise)
       VALUES ($1, 'teacher', $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        userId,
        str(req.body.name, 120, 'Ad soyad', { required: true }),
        str(req.body.email, 190, 'E-posta', { required: true }).toLowerCase(),
        checkPassword(String(req.body.password || ''), 'Şifre'),
        str(req.body.departmentId, 60, 'Bölüm') || null,
        str(req.body.title, 60, 'Akademik Unvan') || 'Öğretim Görevlisi',
        str(req.body.office, 60, 'Ofis / Oda No'),
        str(req.body.phone, 40, 'Dahili / Telefon'),
        str(req.body.expertise, 200, 'Uzmanlık / Çalışma Alanı'),
      ]);
    res.json({ user: await getUser(db, userId) });
  }));

  r.put('/admin/users/:id', wrap(async (req, res) => {
    const current = requireAuth(req);
    const [user] = await db.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
    if (!user) throw notFound('Öğretim elemanı bulunamadı');
    if (current.role !== 'admin' && current.id !== user.id) throw forbidden();

    const canMove = current.role === 'admin' && req.body.departmentId !== undefined;
    const newPass = String(req.body.password || '').trim();
    await db.query(
      `UPDATE users SET name = $2, email = $3, title = $4, department_id = $5, office = $6, phone = $7, expertise = $8, password = $9
       WHERE id = $1`,
      [
        user.id,
        str(req.body.name, 120, 'Ad soyad', { required: true }),
        str(req.body.email, 190, 'E-posta', { required: true }).toLowerCase(),
        user.role === 'teacher' ? str(req.body.title, 60, 'Akademik Unvan') || null : user.title,
        canMove ? str(req.body.departmentId, 60, 'Bölüm') || null : user.department_id,
        str(req.body.office, 60, 'Ofis / Oda No'),
        str(req.body.phone, 40, 'Dahili / Telefon'),
        str(req.body.expertise, 200, 'Uzmanlık Alanı'),
        newPass ? checkPassword(newPass, 'Yeni şifre') : user.password,
      ]);
    res.json({ user: await getUser(db, user.id) });
  }));

  r.delete('/admin/users/:id', wrap(async (req, res) => {
    requireAdmin(req);
    const courses = await db.query('SELECT name FROM courses WHERE teacher_id = $1 ORDER BY created_at', [req.params.id]);
    if (courses.length > 0) {
      throw bad(`Bu öğretim elemanına atanmış ${courses.length} ders bulunuyor (${courses.map((c) => c.name).join(', ')}). Silmeden önce dersleri başka bir akademisyene atamalısınız.`);
    }
    const deleted = await db.query("DELETE FROM users WHERE id = $1 AND role = 'teacher' RETURNING id", [req.params.id]);
    if (!deleted.length) throw notFound();
    res.json({ ok: true });
  }));

  return r;
};
module.exports.getUser = getUser;
module.exports.listStaff = listStaff;
