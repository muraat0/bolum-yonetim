const { Router } = require('express');
const { forbidden, notFound, str, wrap } = require('../http');
const { requireAuth } = require('../session');
const { id } = require('../db');
const { listStaff } = require('./users');

const messageSql = (table, extra = '') => `
  SELECT m.id, ${extra} m.author_id AS "authorId", coalesce(s.display_name, 'Akademisyen') AS "authorName",
         coalesce(s.role, 'teacher') AS "authorRole", s.title AS "authorTitle", d.name AS "departmentName",
         m.body, m.created_at AS "createdAt"
  FROM ${table} m
  LEFT JOIN staff s ON s.id = m.author_id
  LEFT JOIN departments d ON d.id = s.department_id`;

async function listPosts(db, where = 'true', params = []) {
  const posts = await db.query(`${messageSql('lounge_posts')} WHERE ${where} ORDER BY m.created_at DESC`, params);
  const replies = await db.query(
    `${messageSql('lounge_replies', 'm.post_id AS "postId",')} WHERE m.post_id = ANY($1) ORDER BY m.created_at`,
    [posts.map((p) => p.id)]);
  const byPost = Map.groupBy(replies, (x) => x.postId);
  return posts.map((p) => ({ ...p, replies: (byPost.get(p.id) || []).map(({ postId, ...reply }) => reply) }));
}

module.exports = (db) => {
  const r = Router();
  const getPost = async (postId) => (await listPosts(db, 'm.id = $1', [postId]))[0];

  r.get('/lounge', wrap(async (req, res) => {
    requireAuth(req);
    res.json({ posts: await listPosts(db), staff: await listStaff(db) });
  }));

  r.post('/lounge', wrap(async (req, res) => {
    const u = requireAuth(req);
    const postId = id();
    await db.query('INSERT INTO lounge_posts (id, author_id, body) VALUES ($1, $2, $3)',
      [postId, u.id, str(req.body.body, 3000, 'Mesaj', { required: true })]);
    res.json({ post: await getPost(postId) });
  }));

  r.post('/lounge/:id/replies', wrap(async (req, res) => {
    const u = requireAuth(req);
    if (!(await getPost(req.params.id))) throw notFound('Mesaj bulunamadı');
    await db.query('INSERT INTO lounge_replies (id, post_id, author_id, body) VALUES ($1, $2, $3, $4)',
      [id(), req.params.id, u.id, str(req.body.body, 2000, 'Yanıt', { required: true })]);
    res.json({ post: await getPost(req.params.id) });
  }));

  r.delete('/lounge/:id', wrap(async (req, res) => {
    const u = requireAuth(req);
    const post = await getPost(req.params.id);
    if (!post) throw notFound('Mesaj bulunamadı');
    if (u.role !== 'admin' && post.authorId !== u.id) throw forbidden();
    await db.query('DELETE FROM lounge_posts WHERE id = $1', [post.id]);
    res.json({ ok: true });
  }));

  r.delete('/lounge/:postId/replies/:replyId', wrap(async (req, res) => {
    const u = requireAuth(req);
    const post = await getPost(req.params.postId);
    if (!post) throw notFound('Mesaj bulunamadı');
    const reply = post.replies.find((x) => x.id === req.params.replyId);
    if (!reply) throw notFound('Yanıt bulunamadı');
    if (u.role !== 'admin' && reply.authorId !== u.id) throw forbidden();
    await db.query('DELETE FROM lounge_replies WHERE id = $1', [reply.id]);
    res.json({ ok: true });
  }));

  return r;
};
