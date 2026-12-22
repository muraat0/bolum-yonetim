const { Router } = require('express');
const { bad, notFound, str, wrap } = require('../http');
const { requireAuth, requireAdmin } = require('../session');
const { id } = require('../db');

module.exports = (db) => {
  const r = Router();

  r.get('/departments', wrap(async (req, res) => {
    requireAuth(req);
    const departments = await db.query(
      `SELECT d.id, d.name, d.code, d.created_at AS "createdAt",
              (SELECT count(*)::int FROM users u WHERE u.department_id = d.id AND u.role = 'teacher') AS "teacherCount",
              (SELECT count(*)::int FROM courses c WHERE c.department_id = d.id) AS "courseCount"
       FROM departments d ORDER BY d.created_at`, []);
    res.json({ departments });
  }));

  r.post('/departments', wrap(async (req, res) => {
    requireAdmin(req);
    const name = str(req.body.name, 120, 'Bölüm adı', { required: true });
    const code = str(req.body.code, 20, 'Bölüm kodu');
    const [department] = await db.query(
      'INSERT INTO departments (id, name, code) VALUES ($1, $2, $3) RETURNING id, name, code, created_at AS "createdAt"',
      [id(), name, code]);
    res.json({ department });
  }));

  r.delete('/departments/:id', wrap(async (req, res) => {
    requireAdmin(req);
    const [dep] = await db.query(
      `SELECT EXISTS (SELECT 1 FROM courses WHERE department_id = d.id) AS has_courses,
              EXISTS (SELECT 1 FROM users WHERE department_id = d.id AND role = 'teacher') AS has_teachers
       FROM departments d WHERE d.id = $1`, [req.params.id]);
    if (!dep) throw notFound();
    if (dep.has_courses) throw bad('Bu bölüme bağlı aktif dersler var. Önce dersleri silmeli veya başka bölüme aktarmalısınız.');
    if (dep.has_teachers) throw bad('Bu bölüme kayıtlı öğretim elemanları var. Önce hocaların bölümünü değiştirmelisiniz.');
    await db.query('DELETE FROM departments WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  }));

  return r;
};
