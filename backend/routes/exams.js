const { Router } = require('express');
const { forbidden, notFound, str, dateStr, timeStr, wrap } = require('../http');
const { requireAuth } = require('../session');
const { id } = require('../db');

const listExams = (db, where = 'true', params = []) => db.query(
  `SELECT e.id, e.course_id AS "courseId", e.type, e.date, e.time, e.room, e.observer_id AS "observerId", e.notes,
          e.created_by AS "createdBy", e.created_at AS "createdAt", c.name AS "courseName", c.code AS "courseCode",
          c.teacher_id AS "courseTeacherId", t.display_name AS "courseTeacherName", coalesce(o.display_name, 'Atanmadı') AS "observerName"
   FROM exams e
   JOIN courses c ON c.id = e.course_id
   JOIN staff t ON t.id = c.teacher_id
   LEFT JOIN staff o ON o.id = e.observer_id
   WHERE ${where}
   ORDER BY e.date, e.time`, params);

module.exports = (db) => {
  const r = Router();
  const getExam = async (examId) => (await listExams(db, 'e.id = $1', [examId]))[0];

  r.get('/exams', wrap(async (req, res) => {
    requireAuth(req);
    res.json({ exams: await listExams(db) });
  }));

  r.post('/exams', wrap(async (req, res) => {
    const u = requireAuth(req);
    const examId = id();
    await db.query(
      `INSERT INTO exams (id, course_id, type, date, time, room, observer_id, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        examId,
        str(req.body.courseId, 60, 'Ders', { required: true }),
        str(req.body.type, 40, 'Sınav Türü') || 'Vize Sınavı',
        dateStr(req.body.date, 'Sınav Tarihi', { required: true }),
        timeStr(req.body.time, 'Sınav Saati'),
        str(req.body.room, 80, 'Derslik / Amfi', { required: true }),
        str(req.body.observerId, 60, 'Gözetmen Hoca') || null,
        str(req.body.notes, 500, 'Sınav Notu'),
        u.id,
      ]);
    res.json({ exam: await getExam(examId) });
  }));

  r.delete('/exams/:id', wrap(async (req, res) => {
    const u = requireAuth(req);
    const exam = await getExam(req.params.id);
    if (!exam) throw notFound();
    if (u.role !== 'admin' && exam.createdBy !== u.id && exam.courseTeacherId !== u.id) throw forbidden();
    await db.query('DELETE FROM exams WHERE id = $1', [exam.id]);
    res.json({ ok: true });
  }));

  return r;
};
module.exports.listExams = listExams;
