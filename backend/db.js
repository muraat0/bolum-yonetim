// Basit dosya tabanlı veritabanı. Tüm veri data/db.json içinde tutulur.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function emptyDb() {
  return {
    users: [],         // {id, role:'admin'|'teacher', name, title, email, password, departmentId, office, phone, expertise, createdAt}
    departments: [],   // {id, name, code, createdAt}
    courses: [],       // {id, name, code, departmentId, teacherId, term, credits, ects, schedule, room, syllabus, createdAt}
    meetings: [],      // {id, title, departmentId, date, time, location, type, agenda, decisions, organizerId, attendees:[{userId, status, note, updatedAt}], createdAt}
    tasks: [],         // {id, title, description, category, assigneeId, departmentId, dueDate, priority, status, createdBy, createdAt}
    exams: [],         // {id, courseId, type, date, time, room, observerId, notes, createdAt}
    announcements: [], // {id, category, departmentId, title, body, pinned, authorId, authorName, readBy:[], createdAt}
    loungePosts: [],   // {id, authorId, body, createdAt, replies: [{id, authorId, body, createdAt}]}
    authSessions: {}   // { [sid]: { userId, expiresAt } } — Sunucu yeniden başlasa da oturumları korur
  };
}

function load() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const db = emptyDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return db;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    const base = emptyDb();
    const merged = Object.assign(base, parsed);
    merged.users = (merged.users || []).filter((u) => u.role === 'admin' || u.role === 'teacher');
    if (!merged.authSessions || typeof merged.authSessions !== 'object') merged.authSessions = {};
    return merged;
  } catch (e) {
    console.error('data/db.json okunamadı, boş veritabanı kullanılıyor:', e.message);
    return emptyDb();
  }
}

const data = load();

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  }, 50);
}

function id() {
  return crypto.randomBytes(9).toString('base64url');
}

module.exports = { data, save, id };