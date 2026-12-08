// Analysis Service (port 4003): scores an email, checking its links through the
// Link Check Service (4002) and saving the result through the Scan History Service (4001).
require('dotenv').config();

const express = require('express');
const fs = require('fs');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const { extractUrls, checkLinkLocally, score } = require('./analyzer');

const app = express();
const PORT = process.env.PORT || 4003;
const LINK_CHECK_URL = process.env.LINK_CHECK_URL || 'http://localhost:4002';
const HISTORY_SERVICE_URL = process.env.HISTORY_SERVICE_URL || 'http://localhost:4001';
const MAX_LINKS = 10;
const MAX_MESSAGE = 20000;

app.use(express.json({ limit: '200kb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'analysis-service' });
});

const openapi = YAML.parse(fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));

app.use((req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (!process.env.SERVICE_API_KEY || apiKey !== process.env.SERVICE_API_KEY) {
    return res.status(401).json({ error: 'Invalid or missing API key' });
  }
  next();
});

// Call another internal service. Returns { status, body } or throws if it can't be reached.
async function callService(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.SERVICE_API_KEY, ...options.headers },
    signal: AbortSignal.timeout(5000),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

// Check one link with the Link Check Service; fall back to the local blocklist if it fails.
async function checkLink(url, warnings) {
  try {
    const { status, body } = await callService(`${LINK_CHECK_URL}/check`, { method: 'POST', body: JSON.stringify({ url }) });
    if (status === 200 && body && typeof body.suspicious === 'boolean') {
      return { url, suspicious: body.suspicious, source: body.source || 'link-check-service', reason: body.reason || '' };
    }
    if (status === 400) return { url, suspicious: false, source: 'link-check-service', reason: 'Not a checkable URL' };
    throw new Error(`Link Check Service returned ${status}`);
  } catch (err) {
    warnings.add('Link Check Service unavailable; links were checked with the local blocklist only.');
    return checkLinkLocally(url);
  }
}

app.post('/analyze', async (req, res) => {
  const body = req.body || {};
  const message = body.message ?? body.emailText;
  const { userId, note } = body;

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'message is required' });
  }
  if (message.length > MAX_MESSAGE) {
    return res.status(400).json({ error: `message must be at most ${MAX_MESSAGE} characters` });
  }
  if (userId !== undefined && (typeof userId !== 'string' || !userId.trim())) {
    return res.status(400).json({ error: 'userId must be a non-empty string when provided' });
  }
  if (note !== undefined && (typeof note !== 'string' || note.length > 200)) {
    return res.status(400).json({ error: 'note must be a string of at most 200 characters' });
  }

  const warnings = new Set();
  const urls = extractUrls(message).slice(0, MAX_LINKS);
  const links = await Promise.all(urls.map((url) => checkLink(url, warnings)));
  const result = score(message, links);

  // Save a summary (never the email text) when the request is for a user.
  let saved = false;
  let scanId = null;
  if (userId) {
    try {
      const { status, body: saveBody } = await callService(`${HISTORY_SERVICE_URL}/scans`, {
        method: 'POST',
        body: JSON.stringify({
          userId,
          riskLevel: result.riskLevel,
          score: result.score,
          indicators: [...new Set(result.indicators.map((i) => i.type))],
          ...(note ? { note } : {}),
        }),
      });
      if (status === 404) return res.status(404).json({ error: `User '${userId}' was not found.` });
      if (status === 201) { saved = true; scanId = saveBody.id; } else throw new Error(`History returned ${status}`);
    } catch (err) {
      warnings.add('Scan History Service unavailable; this result was not saved.');
    }
  }

  res.json({ ...result, saved, scanId, warnings: [...warnings], timestamp: new Date().toISOString() });
});

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON in request body' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Analysis Service listening on http://localhost:${PORT}`));
}

module.exports = app;
