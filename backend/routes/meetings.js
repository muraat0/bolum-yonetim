const { Router } = require('express');
const { bad, forbidden, notFound, str, dateStr, timeStr, wrap } = require('../http');
const { requireAuth } = require('../session');
const { id } = require('../db');

const count = (attendees, status) => attendees.filter((a) => a.status === status).length;

// where: meetings tablosu (m) üzerinde ek koşul. Toplantılar en yeniden eskiye sıralanır.
async function listMeetings(db, viewerId, where = 'true', params = []) {
  const meetings = await db.query(
    `SELECT m.id, m.title, m.department_id AS "departmentId", coalesce(d.name, 'Tüm Bölüm / Fakülte Geneli') AS "departmentName",
            m.date, m.time, m.location, m.type, m.agenda, m.decisions,
            m.organizer_id AS "organizerId", coalesce(o.display_name, 'Bölüm Başkanlığı') AS "organizerName", m.created_at AS "createdAt"
     FROM meetings m
     LEFT JOIN departments d ON d.id = m.department_id
     LEFT JOIN staff o ON o.id = m.organizer_id
     WHERE ${where}
     ORDER BY m.date DESC, m.time DESC`, params);

  // Bölüm toplantısına o bölümün kadrosu ve yöneticiler, genel toplantıya herkes davetlidir.
  const invited = await db.query(
    `SELECT m.id AS "meetingId", s.id AS "userId", s.display_name AS name, s.role,
            coalesce(a.status, 'bekliyor') AS status, coalesce(a.note, '') AS note, a.updated_at AS "updatedAt"
     FROM meetings m
     JOIN staff s ON m.department_id IS NULL OR s.department_id IS NULL OR s.department_id = m.department_id OR s.role = 'admin'
     LEFT JOIN meeting_attendees a ON a.meeting_id = m.id AND a.user_id = s.id
     WHERE m.id = ANY($1)
     ORDER BY s.created_at`, [meetings.map((m) => m.id)]);
  const byMeeting = Map.groupBy(invited, (a) => a.meetingId);

  return meetings.map((m) => {
    const attendees = (byMeeting.get(m.id) || []).map(({ meetingId, ...a }) => a);
    const mine = attendees.find((a) => a.userId === viewerId);
    return {
      ...m,
      attendees,
      attendingCount: count(attendees, 'katiliyor'),
      excusedCount: count(attendees, 'mazeretli'),
      pendingCount: count(attendees, 'bekliyor'),
      myStatus: mine ? mine.status : 'bekliyor',
      myNote: mine ? mine.note : '',
    };
  });
}

module.exports = (db) => {
  const r = Router();
  const getMeeting = async (meetingId, viewerId) => (await listMeetings(db, viewerId, 'm.id = $1', [meetingId]))[0];

  r.get('/meetings', wrap(async (req, res) => {
    const u = requireAuth(req);
    res.json({ meetings: await listMeetings(db, u.id) });
  }));

  r.post('/meetings', wrap(async (req, res) => {
    const u = requireAuth(req);
    const meetingId = id();
    const values = [
      meetingId,
      str(req.body.title, 160, 'Toplantı başlığı', { required: true }),
      dateStr(req.body.date, 'Tarih', { required: true }),
      timeStr(req.body.time, 'Saat'),
      str(req.body.location, 160, 'Toplantı yeri / bağlantı', { required: true }),
      str(req.body.type, 60, 'Toplantı türü') || 'Bölüm Kurulu',
      str(req.body.departmentId, 60, 'Bölüm') || null,
      str(req.body.agenda, 4000, 'Gündem maddeleri', { required: true }),
      str(req.body.decisions, 6000, 'Toplantı kararları'),
      u.id,
    ];
    await db.tx(async (query) => {
      await query(
        `INSERT INTO meetings (id, title, date, time, location, type, department_id, agenda, decisions, organizer_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`, values);
      await query(
        `INSERT INTO meeting_attendees (meeting_id, user_id, status, note) VALUES ($1, $2, 'katiliyor', 'Toplantı Düzenleyicisi')`,
        [meetingId, u.id]);
    });
    res.json({ meeting: await getMeeting(meetingId, u.id) });
  }));

  r.post('/meetings/:id/rsvp', wrap(async (req, res) => {
    const u = requireAuth(req);
    const [m] = await db.query('SELECT id FROM meetings WHERE id = $1', [req.params.id]);
    if (!m) throw notFound('Toplantı bulunamadı');
    const { status } = req.body;
    if (!['katiliyor', 'mazeretli', 'bekliyor'].includes(status)) throw bad('Geçersiz katılım durumu');
    const note = str(req.body.note, 300, 'Mazeret / Not');
    await db.query(
      `INSERT INTO meeting_attendees (meeting_id, user_id, status, note) VALUES ($1, $2, $3, $4)
       ON CONFLICT (meeting_id, user_id) DO UPDATE SET status = $3, note = $4, updated_at = clock_timestamp()`,
      [m.id, u.id, status, note]);
    res.json({ meeting: await getMeeting(m.id, u.id) });
  }));

  r.put('/meetings/:id/decisions', wrap(async (req, res) => {
    const u = requireAuth(req);
    const [m] = await db.query('SELECT id, organizer_id FROM meetings WHERE id = $1', [req.params.id]);
    if (!m) throw notFound('Toplantı bulunamadı');
    if (u.role !== 'admin' && m.organizer_id !== u.id) throw forbidden('Sadece bölüm yöneticisi veya toplantıyı oluşturan akademisyen tutanak güncelleyebilir');
    await db.query('UPDATE meetings SET decisions = $2 WHERE id = $1', [m.id, str(req.body.decisions, 6000, 'Karar özeti / Tutanak')]);
    res.json({ meeting: await getMeeting(m.id, u.id) });
  }));

  r.delete('/meetings/:id', wrap(async (req, res) => {
    const u = requireAuth(req);
    const [m] = await db.query('SELECT id, organizer_id FROM meetings WHERE id = $1', [req.params.id]);
    if (!m) throw notFound();
    if (u.role !== 'admin' && m.organizer_id !== u.id) throw forbidden();
    await db.query('DELETE FROM meetings WHERE id = $1', [m.id]);
    res.json({ ok: true });
  }));

  return r;
};
module.exports.listMeetings = listMeetings;
