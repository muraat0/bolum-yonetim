const { Router } = require('express');
const { bad, forbidden, notFound, str, intBetween, wrap } = require('../http');
const { requireAuth, requireAdmin } = require('../session');
const { id } = require('../db');

const listCourses = (db, where = 'true', params = []) => db.query(
  `SELECT c.id, c.name, c.code, c.department_id AS "departmentId", c.teacher_id AS "teacherId", c.term, c.credits, c.ects,
          c.schedule, c.room, c.syllabus, c.created_at AS "createdAt", t.display_name AS "teacherName", d.name AS "departmentName"
   FROM courses c
   JOIN staff t ON t.id = c.teacher_id
   JOIN departments d ON d.id = c.department_id
   WHERE ${where}
   ORDER BY c.created_at`, params);

module.exports = (db) => {
  const r = Router();
  const getCourse = async (courseId) => (await listCourses(db, 'c.id = $1', [courseId]))[0];

  async function requireTeacher(teacherId) {
    const [t] = await db.query("SELECT 1 FROM users WHERE id = $1 AND role = 'teacher'", [teacherId]);
    if (!t) throw bad('Öğretim elemanı bulunamadı');
  }

  r.get('/courses', wrap(async (req, res) => {
    const u = requireAuth(req);
    const onlyMine = req.query.mine === '1' && u.role === 'teacher';
    res.json({ courses: onlyMine ? await listCourses(db, 'c.teacher_id = $1', [u.id]) : await listCourses(db) });
  }));

  r.post('/courses', wrap(async (req, res) => {
    requireAdmin(req);
    const courseId = id();
    const values = [
      courseId,
      str(req.body.name, 150, 'Ders adı', { required: true }),
      str(req.body.code, 30, 'Ders kodu', { required: true }),
      str(req.body.departmentId, 60, 'Bölüm', { required: true }),
      str(req.body.teacherId, 60, 'Sorumlu Öğretim Elemanı', { required: true }),
      str(req.body.term, 40, 'Dönem') || 'Güz',
      intBetween(req.body.credits, 1, 15, 3),
      intBetween(req.body.ects, 1, 30, 5),
      str(req.body.schedule, 120, 'Ders Günü ve Saati'),
      str(req.body.room, 80, 'Derslik / Amfi'),
      str(req.body.syllabus, 5000, 'Ders İçeriği / Haftalık Müfredat Özeti'),
    ];
    await requireTeacher(values[4]);
    await db.query(
      `INSERT INTO courses (id, name, code, department_id, teacher_id, term, credits, ects, schedule, room, syllabus)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`, values);
    res.json({ course: await getCourse(courseId) });
  }));

  r.put('/courses/:id', wrap(async (req, res) => {
    const u = requireAuth(req);
    const course = await getCourse(req.params.id);
    if (!course) throw notFound('Ders bulunamadı');
    if (u.role !== 'admin' && course.teacherId !== u.id) throw forbidden();

    const next = { ...course };
    if (u.role === 'admin') {
      if (req.body.name) next.name = str(req.body.name, 150, 'Ders adı', { required: true });
      if (req.body.code) next.code = str(req.body.code, 30, 'Ders kodu', { required: true });
      if (req.body.departmentId) next.departmentId = str(req.body.departmentId, 60, 'Bölüm', { required: true });
      if (req.body.term) next.term = str(req.body.term, 40, 'Dönem');
      if (req.body.credits !== undefined) next.credits = intBetween(req.body.credits, 1, 15, 3);
      if (req.body.ects !== undefined) next.ects = intBetween(req.body.ects, 1, 30, 5);
      if (req.body.teacherId) {
        next.teacherId = str(req.body.teacherId, 60, 'Öğretim Elemanı', { required: true });
        await requireTeacher(next.teacherId);
      }
    }
    if (req.body.schedule !== undefined) next.schedule = str(req.body.schedule, 120, 'Ders Günü ve Saati');
    if (req.body.room !== undefined) next.room = str(req.body.room, 80, 'Derslik / Amfi');
    if (req.body.syllabus !== undefined) next.syllabus = str(req.body.syllabus, 5000, 'Haftalık Müfredat ve Ders Notu');

    await db.query(
      `UPDATE courses SET name = $2, code = $3, department_id = $4, teacher_id = $5, term = $6, credits = $7, ects = $8,
                          schedule = $9, room = $10, syllabus = $11
       WHERE id = $1`,
      [next.id, next.name, next.code, next.departmentId, next.teacherId, next.term, next.credits, next.ects, next.schedule, next.room, next.syllabus]);
    res.json({ course: await getCourse(next.id) });
  }));

  r.delete('/courses/:id', wrap(async (req, res) => {
    requireAdmin(req);
    const deleted = await db.query('DELETE FROM courses WHERE id = $1 RETURNING id', [req.params.id]);
    if (!deleted.length) throw notFound();
    res.json({ ok: true });
  }));

  return r;
};
