const { Router } = require('express');
const { bad, forbidden, notFound, str, dateStr, wrap } = require('../http');
const { requireAuth } = require('../session');
const { id } = require('../db');

// Tamamlanan görevler sona, kalanlar son tarihe göre sıralanır.
const listTasks = (db, where = 'true', params = []) => db.query(
  `SELECT t.id, t.title, t.description, t.category, t.assignee_id AS "assigneeId", t.department_id AS "departmentId",
          coalesce(t.due_date::text, '') AS "dueDate", t.priority, t.status, t.created_by AS "createdBy", t.created_at AS "createdAt",
          coalesce(a.display_name, 'Atanmadı') AS "assigneeName", coalesce(c.display_name, 'Bölüm Başkanlığı') AS "creatorName",
          d.name AS "departmentName"
   FROM tasks t
   LEFT JOIN staff a ON a.id = t.assignee_id
   LEFT JOIN staff c ON c.id = t.created_by
   LEFT JOIN departments d ON d.id = t.department_id
   WHERE ${where}
   ORDER BY t.status = 'tamamlandi', t.due_date NULLS LAST, t.created_at`, params);

module.exports = (db) => {
  const r = Router();
  const getTask = async (taskId) => (await listTasks(db, 't.id = $1', [taskId]))[0];

  r.get('/tasks', wrap(async (req, res) => {
    requireAuth(req);
    res.json({ tasks: await listTasks(db) });
  }));

  r.post('/tasks', wrap(async (req, res) => {
    const u = requireAuth(req);
    const taskId = id();
    // Görev, sorumlu kişinin bölümüne kaydedilir.
    await db.query(
      `INSERT INTO tasks (id, title, description, category, assignee_id, due_date, priority, created_by, department_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, (SELECT department_id FROM users WHERE id = $5))`,
      [
        taskId,
        str(req.body.title, 160, 'Görev / Komisyon başlığı', { required: true }),
        str(req.body.description, 2000, 'Açıklama'),
        str(req.body.category, 60, 'Kategori') || 'Komisyon',
        str(req.body.assigneeId, 60, 'Sorumlu Öğretim Elemanı', { required: true }),
        dateStr(req.body.dueDate, 'Son Tarih'),
        ['normal', 'yuksek', 'acil'].includes(req.body.priority) ? req.body.priority : 'normal',
        u.id,
      ]);
    res.json({ task: await getTask(taskId) });
  }));

  r.put('/tasks/:id/status', wrap(async (req, res) => {
    const u = requireAuth(req);
    const task = await getTask(req.params.id);
    if (!task) throw notFound();
    if (u.role !== 'admin' && task.assigneeId !== u.id && task.createdBy !== u.id) throw forbidden();
    const { status } = req.body;
    if (!['bekliyor', 'devam', 'tamamlandi'].includes(status)) throw bad('Geçersiz görev durumu');
    await db.query('UPDATE tasks SET status = $2 WHERE id = $1', [task.id, status]);
    res.json({ task: { ...task, status } });
  }));

  r.delete('/tasks/:id', wrap(async (req, res) => {
    const u = requireAuth(req);
    const task = await getTask(req.params.id);
    if (!task) throw notFound();
    if (u.role !== 'admin' && task.createdBy !== u.id) throw forbidden();
    await db.query('DELETE FROM tasks WHERE id = $1', [task.id]);
    res.json({ ok: true });
  }));

  return r;
};
module.exports.listTasks = listTasks;
