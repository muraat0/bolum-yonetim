const express = require('express');
const path = require('path');
const { loadUser } = require('./session');

const FRONTEND = path.join(__dirname, '..', 'frontend');
const ROUTES = ['auth', 'pulse', 'departments', 'users', 'meetings', 'tasks', 'courses', 'exams', 'announcements', 'lounge'];

function createApp(db) {
  const app = express();
  if (process.env.TRUST_PROXY) app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb' }));
  app.use(express.static(FRONTEND));

  app.use('/api', loadUser(db));
  for (const name of ROUTES) app.use('/api', require(`./routes/${name}`)(db));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Bulunamadı' }));

  app.get('*', (req, res) => res.sendFile(path.join(FRONTEND, 'index.html')));
  return app;
}

module.exports = { createApp };
