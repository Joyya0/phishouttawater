// Scan History Service: all database access lives in this module.
// Every query is parameterized (no SQL is built from user input).
const { DatabaseSync } = require('node:sqlite');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const file = process.env.DB_FILE || path.join(__dirname, 'data', 'history.db');
fs.mkdirSync(path.dirname(file), { recursive: true });

const db = new DatabaseSync(file);
db.exec('PRAGMA foreign_keys = ON');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS scans (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    risk_level  TEXT NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High')),
    score       INTEGER NOT NULL CHECK (score >= 0),
    indicators  TEXT NOT NULL,
    note        TEXT,
    created_at  TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_scans_user ON scans (user_id, created_at);
`);

// ---- password hashing (built-in scrypt, no extra dependency) ----
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

// ---- row mappers ----
const userFromRow = (r) => r && { id: r.id, username: r.username, createdAt: r.created_at };
const scanFromRow = (r) => r && {
  id: r.id,
  userId: r.user_id,
  riskLevel: r.risk_level,
  score: r.score,
  indicators: JSON.parse(r.indicators),
  note: r.note,
  createdAt: r.created_at,
};

// ---- users ----
function createUser(username, password, id = crypto.randomUUID(), createdAt = new Date().toISOString()) {
  db.prepare('INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .run(id, username, hashPassword(password), createdAt);
  return getUser(id);
}

function getUser(id) {
  return userFromRow(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
}

function getUserByUsername(username) {
  return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
}

function checkLogin(username, password) {
  const row = getUserByUsername(username);
  return row && verifyPassword(password, row.password_hash) ? userFromRow(row) : null;
}

// ---- scans ----
function createScan({ userId, riskLevel, score, indicators, note }, id = crypto.randomUUID(), createdAt = new Date().toISOString()) {
  db.prepare(
    'INSERT INTO scans (id, user_id, risk_level, score, indicators, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, userId, riskLevel, score, JSON.stringify(indicators), note ?? null, createdAt);
  return getScan(id);
}

function getScan(id) {
  return scanFromRow(db.prepare('SELECT * FROM scans WHERE id = ?').get(id));
}

function listScans({ userId, riskLevel, limit = 50, offset = 0 }) {
  const where = [];
  const params = [];
  if (userId) { where.push('user_id = ?'); params.push(userId); }
  if (riskLevel) { where.push('risk_level = ?'); params.push(riskLevel); }
  const sql = `SELECT * FROM scans ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  return db.prepare(sql).all(...params, limit, offset).map(scanFromRow);
}

function updateScanNote(id, note) {
  const { changes } = db.prepare('UPDATE scans SET note = ? WHERE id = ?').run(note, id);
  return changes ? getScan(id) : null;
}

function deleteScan(id) {
  return db.prepare('DELETE FROM scans WHERE id = ?').run(id).changes > 0;
}

function clearAll() {
  db.exec('DELETE FROM scans; DELETE FROM users;');
}

module.exports = {
  createUser, getUser, checkLogin, getUserByUsername,
  createScan, getScan, listScans, updateScanNote, deleteScan, clearAll,
};
