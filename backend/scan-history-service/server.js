// Scan History Service (port 4001): owns users and saved scan summaries.
require('dotenv').config();

const express = require('express');
const fs = require('fs');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 4001;
const RISK_LEVELS = ['Low', 'Medium', 'High'];

app.use(express.json({ limit: '200kb' }));

// Public: health and Swagger UI (no API key needed)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'scan-history-service' });
});

const openapi = YAML.parse(fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));

// Internal API key: every route below requires the x-api-key header
app.use((req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (!process.env.SERVICE_API_KEY || apiKey !== process.env.SERVICE_API_KEY) {
    return res.status(401).json({ error: 'Invalid or missing API key' });
  }
  next();
});

const bad = (res, message) => res.status(400).json({ error: message });
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

// ---------------- users ----------------

// Register
app.post('/users', (req, res) => {
  const { username, password } = req.body || {};
  if (!isNonEmptyString(username) || username.trim().length < 3 || username.trim().length > 30) {
    return bad(res, 'username is required (3-30 characters)');
  }
  if (typeof password !== 'string' || password.length < 6) {
    return bad(res, 'password is required (at least 6 characters)');
  }
  if (db.getUserByUsername(username.trim())) {
    return res.status(409).json({ error: `Username '${username.trim()}' is already taken.` });
  }
  res.status(201).json(db.createUser(username.trim(), password));
});

// Login
app.post('/users/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!isNonEmptyString(username) || typeof password !== 'string' || !password) {
    return bad(res, 'username and password are required');
  }
  const user = db.checkLogin(username.trim(), password);
  if (!user) return res.status(401).json({ error: 'Invalid username or password' });
  res.json(user);
});

app.get('/users/:id', (req, res) => {
  const user = db.getUser(req.params.id);
  if (!user) return res.status(404).json({ error: `User '${req.params.id}' was not found.` });
  res.json(user);
});

// ---------------- scans ----------------

// Create a scan summary (never the email text)
app.post('/scans', (req, res) => {
  const { userId, riskLevel, score, indicators, note } = req.body || {};
  if (!isNonEmptyString(userId)) return bad(res, 'userId is required');
  if (!RISK_LEVELS.includes(riskLevel)) return bad(res, "riskLevel must be 'Low', 'Medium' or 'High'");
  if (!Number.isInteger(score) || score < 0) return bad(res, 'score must be a whole number 0 or higher');
  if (!Array.isArray(indicators) || !indicators.every((i) => typeof i === 'string')) {
    return bad(res, 'indicators must be an array of strings');
  }
  if (note !== undefined && note !== null && (typeof note !== 'string' || note.length > 200)) {
    return bad(res, 'note must be a string of at most 200 characters');
  }
  if (!db.getUser(userId)) return res.status(404).json({ error: `User '${userId}' was not found.` });
  res.status(201).json(db.createScan({ userId, riskLevel, score, indicators, note }));
});

// List scans, newest first. Filters: userId, riskLevel. Paging: limit, offset.
// GET /history is an alias used by the AI Agent Service.
app.get(['/scans', '/history'], (req, res) => {
  const { userId, riskLevel } = req.query;
  if (riskLevel !== undefined && !RISK_LEVELS.includes(riskLevel)) {
    return bad(res, "riskLevel must be 'Low', 'Medium' or 'High'");
  }
  const limit = req.query.limit === undefined ? 50 : Number(req.query.limit);
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) return bad(res, 'limit must be a whole number from 1 to 200');
  if (!Number.isInteger(offset) || offset < 0) return bad(res, 'offset must be a whole number 0 or higher');
  res.json(db.listScans({ userId, riskLevel, limit, offset }));
});

app.get('/scans/:id', (req, res) => {
  const scan = db.getScan(req.params.id);
  if (!scan) return res.status(404).json({ error: `Scan '${req.params.id}' was not found.` });
  res.json(scan);
});

// Update: only the note can be changed
app.patch('/scans/:id', (req, res) => {
  const { note } = req.body || {};
  if (typeof note !== 'string' || note.length > 200) return bad(res, 'note is required (a string of at most 200 characters)');
  const scan = db.updateScanNote(req.params.id, note);
  if (!scan) return res.status(404).json({ error: `Scan '${req.params.id}' was not found.` });
  res.json(scan);
});

app.delete('/scans/:id', (req, res) => {
  if (!db.deleteScan(req.params.id)) return res.status(404).json({ error: `Scan '${req.params.id}' was not found.` });
  res.status(204).end();
});

// ---------------- errors ----------------
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON in request body' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Scan History Service listening on http://localhost:${PORT}`));
}

module.exports = app;
