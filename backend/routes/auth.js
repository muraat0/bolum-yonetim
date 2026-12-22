const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { bad, str, wrap } = require('../http');
const { verifyPassword } = require('../auth');
const { openSession, closeSession } = require('../session');
const { getUser } = require('./users');

module.exports = (db) => {
  const r = Router();

  // 15 dakikada IP başına en fazla 10 hatalı deneme. Başarılı girişler sayılmaz.
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Çok fazla hatalı deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin.' },
  });

  r.post('/auth/login', loginLimit, wrap(async (req, res) => {
    const login = str(req.body.login, 190, 'Kurumsal E-posta', { required: true }).toLowerCase();
    const password = String(req.body.password || '');
    const [user] = await db.query('SELECT id, password FROM users WHERE email = $1', [login]);
    if (!user || !verifyPassword(password, user.password)) {
      throw bad('Kurumsal e-posta adresi veya şifre hatalı');
    }
    await openSession(db, res, user.id);
    res.json({ user: await getUser(db, user.id) });
  }));

  r.post('/auth/logout', wrap(async (req, res) => {
    await closeSession(db, req, res);
    res.json({ ok: true });
  }));

  r.get('/me', wrap(async (req, res) => {
    res.json({ user: req.user ? await getUser(db, req.user.id) : null });
  }));

  return r;
};
