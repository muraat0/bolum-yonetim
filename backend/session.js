// Çerez tabanlı kalıcı oturumlar.
const crypto = require('crypto');
const { HttpError, forbidden } = require('./http');

const COOKIE = 'byid';
const SESSION_DAYS = 14;

function sessionId(req) {
  const pair = (req.headers.cookie || '').split(';').map((p) => p.trim()).find((p) => p.startsWith(`${COOKIE}=`));
  return pair ? pair.slice(COOKIE.length + 1) : null;
}

function setCookie(res, value, maxAge) {
  const secure = process.env.TRUST_PROXY ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; HttpOnly; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`);
}

const loadUser = (db) => async (req, res, next) => {
  try {
    const sid = sessionId(req);
    const [user] = sid ? await db.query(
      `SELECT s.* FROM sessions JOIN staff s ON s.id = sessions.user_id
       WHERE sessions.id = $1 AND expires_at > now()`, [sid]) : [];
    req.user = user || null;
    next();
  } catch (e) { next(e); }
};

async function openSession(db, res, userId) {
  const sid = crypto.randomBytes(24).toString('base64url');
  await db.query('DELETE FROM sessions WHERE expires_at <= now()', []);
  await db.query('INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))', [sid, userId, SESSION_DAYS]);
  setCookie(res, sid, SESSION_DAYS * 86400);
}

async function closeSession(db, req, res) {
  await db.query('DELETE FROM sessions WHERE id = $1', [sessionId(req)]);
  setCookie(res, '', 0);
}

function requireAuth(req) {
  if (!req.user) throw new HttpError(401, 'Oturum açmanız gerekiyor');
  return req.user;
}

function requireAdmin(req) {
  const u = requireAuth(req);
  if (u.role !== 'admin') throw forbidden();
  return u;
}

module.exports = { loadUser, openSession, closeSession, requireAuth, requireAdmin };
