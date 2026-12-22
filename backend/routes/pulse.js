// Sağ kenar çubuğu: yaklaşan kayıtlar, okunmamış duyurular ve genel sayılar.
const { Router } = require('express');
const { wrap } = require('../http');
const { requireAuth } = require('../session');
const { dateInDays } = require('../dates');
const { listMeetings } = require('./meetings');
const { listTasks } = require('./tasks');
const { listExams } = require('./exams');
const { listAnnouncements } = require('./announcements');

module.exports = (db) => {
  const r = Router();

  r.get('/sidebar-pulse', wrap(async (req, res) => {
    const u = requireAuth(req);
    const isAdmin = u.role === 'admin';
    const today = dateInDays(0);

    const upcomingMeetings = (await listMeetings(db, u.id,
      'm.date >= $1 AND ($2 OR m.department_id IS NULL OR $3::text IS NULL OR m.department_id = $3)',
      [today, isAdmin, u.department_id])).reverse();
    const announcements = await listAnnouncements(db, u.id);
    const tasks = await listTasks(db, "t.status <> 'tamamlandi' AND ($1 OR t.assignee_id = $2)", [isAdmin, u.id]);
    const exams = await listExams(db, 'e.date >= $1', [today]);
    const [stats] = await db.query(
      `SELECT (SELECT count(*)::int FROM departments) AS "departmentCount",
              (SELECT count(*)::int FROM users WHERE role = 'teacher') AS "teacherCount",
              (SELECT count(*)::int FROM courses) AS "courseCount",
              (SELECT count(*)::int FROM tasks WHERE status <> 'tamamlandi') AS "openTaskCount"`, []);

    res.json({
      upcomingMeetings: upcomingMeetings.slice(0, 5),
      pendingRsvpCount: upcomingMeetings.filter((m) => m.myStatus === 'bekliyor').length,
      recentAnnouncements: announcements.slice(0, 5),
      unreadAnnCount: announcements.filter((a) => !a.isRead).length,
      myActiveTasks: tasks.slice(0, 5),
      upcomingExams: exams.slice(0, 4),
      stats: { ...stats, upcomingMeetingCount: upcomingMeetings.length },
    });
  }));

  return r;
};
