const { Router } = require('express');
const { forbidden, notFound, str, wrap } = require('../http');
const { requireAuth } = require('../session');
const { id } = require('../db');

// Sabitlenenler önce, sonra en yeniler. where koşulundaki parametreler $2'den başlar.
const listAnnouncements = (db, viewerId, where = 'true', params = []) => db.query(
  `SELECT a.id, a.category, a.department_id AS "departmentId", coalesce(d.name, 'Fakülte / Tüm Bölümler') AS "departmentName",
          a.title, a.body, a.pinned, a.author_id AS "authorId", coalesce(s.display_name, a.author_name) AS "authorName",
          (SELECT count(*)::int FROM announcement_reads WHERE announcement_id = a.id) AS "readCount",
          EXISTS (SELECT 1 FROM announcement_reads WHERE announcement_id = a.id AND user_id = $1) AS "isRead",
          a.created_at AS "createdAt"
   FROM announcements a
   LEFT JOIN departments d ON d.id = a.department_id
   LEFT JOIN staff s ON s.id = a.author_id
   WHERE ${where}
   ORDER BY a.pinned DESC, a.created_at DESC`, [viewerId, ...params]);

module.exports = (db) => {
  const r = Router();
  const getAnnouncement = async (annId, viewerId) => (await listAnnouncements(db, viewerId, 'a.id = $2', [annId]))[0];

  r.get('/announcements', wrap(async (req, res) => {
    const u = requireAuth(req);
    res.json({ announcements: await listAnnouncements(db, u.id) });
  }));

  r.post('/announcements', wrap(async (req, res) => {
    const u = requireAuth(req);
    const annId = id();
    const values = [
      annId,
      str(req.body.category, 60, 'Kategori') || 'Bölüm Duyurusu',
      str(req.body.departmentId, 60, 'Bölüm') || null,
      str(req.body.title, 150, 'Duyuru Başlığı', { required: true }),
      str(req.body.body, 4000, 'Duyuru İçeriği', { required: true }),
      !!req.body.pinned,
      u.id,
      u.display_name,
    ];
    await db.tx(async (query) => {
      await query(
        `INSERT INTO announcements (id, category, department_id, title, body, pinned, author_id, author_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, values);
      await query('INSERT INTO announcement_reads (announcement_id, user_id) VALUES ($1, $2)', [annId, u.id]);
    });
    res.json({ announcement: await getAnnouncement(annId, u.id) });
  }));

  r.post('/announcements/:id/read', wrap(async (req, res) => {
    const u = requireAuth(req);
    if (!(await getAnnouncement(req.params.id, u.id))) throw notFound();
    await db.query('INSERT INTO announcement_reads (announcement_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.params.id, u.id]);
    res.json({ ok: true, announcement: await getAnnouncement(req.params.id, u.id) });
  }));

  r.delete('/announcements/:id', wrap(async (req, res) => {
    const u = requireAuth(req);
    const ann = await getAnnouncement(req.params.id, u.id);
    if (!ann) throw notFound();
    if (u.role !== 'admin' && ann.authorId !== u.id) throw forbidden();
    await db.query('DELETE FROM announcements WHERE id = $1', [ann.id]);
    res.json({ ok: true });
  }));

  return r;
};
module.exports.listAnnouncements = listAnnouncements;
