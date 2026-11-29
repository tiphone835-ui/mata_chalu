// Maata Chalu Backend REST API Server
// Built with native Node.js HTTP & SQLite (DatabaseSync) - Zero external npm dependencies

const http = require('http');
const url = require('url');
const db = require('./db/db');
const seedDatabase = require('./db/seed');

const { handleMorningSummary, handleGetRegister, handleSetupVoice, handleParseVoiceSetup, handleUpdateRegisterEntry, handleDeleteRegisterEntry, handleAddRegisterEntry } = require('./routes/asha');
const { handleReminderReply, handleGetPatientReminders } = require('./routes/reminders');
const { handleRecordConsent } = require('./routes/consent');
const { wisprFlowService } = require('./services/wisprflow');

const PORT = process.env.API_PORT || 4000;

let isSeeded = false;
function ensureDatabaseSeeded() {
  if (isSeeded) return;
  try {
    const ashaCount = db.queryOne(`SELECT COUNT(*) as count FROM asha_workers`);
    if (!ashaCount || ashaCount.count === 0) {
      seedDatabase();
    }
    isSeeded = true;
  } catch (err) {
    console.warn('Auto-seed check note:', err.message);
    try {
      seedDatabase();
      isSeeded = true;
    } catch (e) {
      // safe fallback
    }
  }
}

// Request dispatcher for both standalone server and serverless environments
async function handleRequest(req, res) {
  try {
    ensureDatabaseSeeded();

    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    const method = req.method.toUpperCase();

    // CORS Headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-consent-view');

    if (method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    // JSON response helper
    res.json = (data) => {
      if (!res.headersSent) {
        res.writeHead(res.statusCode || 200, { 'Content-Type': 'application/json; charset=utf-8' });
      }
      res.end(JSON.stringify(data, null, 2));
    };

    res.status = (code) => {
      res.statusCode = code;
      return res;
    };

    req.query = parsedUrl.query;
    req.params = {};

    // Body parsing helper for POST / PUT
    if (method === 'POST' || method === 'PUT') {
      if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
        // Pre-parsed body (e.g. Vercel serverless request)
        dispatchRoute(method, pathname, req, res);
      } else if (req.complete || req.readableEnded) {
        req.body = req.body || {};
        dispatchRoute(method, pathname, req, res);
      } else {
        let bodyData = '';
        req.on('data', chunk => { bodyData += chunk; });
        req.on('end', () => {
          try {
            req.body = bodyData ? JSON.parse(bodyData) : (req.body || {});
          } catch (e) {
            req.body = req.body || {};
          }
          dispatchRoute(method, pathname, req, res);
        });
        req.on('error', () => {
          req.body = req.body || {};
          dispatchRoute(method, pathname, req, res);
        });
      }
    } else {
      req.body = req.body || {};
      dispatchRoute(method, pathname, req, res);
    }
  } catch (err) {
    console.error('Unhandled API Error in handleRequest:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Internal Server Error', message: err.message }));
    }
  }
}

// Minimal, robust Express-compatible router
function createServer() {
  return http.createServer((req, res) => {
    handleRequest(req, res);
  });
}

function dispatchRoute(method, pathname, req, res) {
  // 1. GET /
  if (method === 'GET' && (pathname === '/' || pathname === '/health')) {
    return res.json({
      name: 'Maata Chalu (మాట చాలు) Backend API',
      version: '1.0.0-hackathon-mvp',
      status: 'healthy',
      endpoints: [
        'POST /asha/:id/setup-voice',
        'GET /asha/:id/morning-summary',
        'GET /asha/:id/register?type=pregnant|child|vaccine|household|hiv',
        'POST /reminder/:id/reply',
        'GET /patient/:id/reminders',
        'POST /consent'
      ]
    });
  }

  // 2. GET /asha/:id/morning-summary
  const morningMatch = pathname.match(/^\/asha\/([a-zA-Z0-9_-]+)\/morning-summary$/);
  if (method === 'GET' && morningMatch) {
    req.params.id = morningMatch[1];
    return handleMorningSummary(req, res);
  }

  // 3. GET /asha/:id/register
  const registerMatch = pathname.match(/^\/asha\/([a-zA-Z0-9_-]+)\/register$/);
  if (method === 'GET' && registerMatch) {
    req.params.id = registerMatch[1];
    return handleGetRegister(req, res);
  }

  // 3b. PUT /asha/:id/register/:entryId (ASHA Manual Correction)
  const registerUpdateMatch = pathname.match(/^\/asha\/([a-zA-Z0-9_-]+)\/register\/([a-zA-Z0-9_-]+)$/);
  if (method === 'PUT' && registerUpdateMatch) {
    req.params.id = registerUpdateMatch[1];
    req.params.entryId = registerUpdateMatch[2];
    return handleUpdateRegisterEntry(req, res);
  }

  // 3b2. DELETE /asha/:id/register/:entryId (ASHA Delete Register Entry)
  if (method === 'DELETE' && registerUpdateMatch) {
    req.params.id = registerUpdateMatch[1];
    req.params.entryId = registerUpdateMatch[2];
    return handleDeleteRegisterEntry(req, res);
  }

  // 3c. POST /asha/:id/register/entry (ASHA Add Register Entry)
  const registerAddMatch = pathname.match(/^\/asha\/([a-zA-Z0-9_-]+)\/register\/entry$/);
  if (method === 'POST' && registerAddMatch) {
    req.params.id = registerAddMatch[1];
    return handleAddRegisterEntry(req, res);
  }

  // 4. POST /asha/:id/setup-voice-parse
  const parseMatch = pathname.match(/^\/asha\/([a-zA-Z0-9_-]+)\/setup-voice-parse$/);
  if (method === 'POST' && parseMatch) {
    req.params.id = parseMatch[1];
    return handleParseVoiceSetup(req, res);
  }

  // 5. POST /asha/:id/setup-voice
  const setupMatch = pathname.match(/^\/asha\/([a-zA-Z0-9_-]+)\/setup-voice$/);
  if (method === 'POST' && setupMatch) {
    req.params.id = setupMatch[1];
    return handleSetupVoice(req, res);
  }

  // 5. POST /reminder/:id/reply
  const replyMatch = pathname.match(/^\/reminder\/([a-zA-Z0-9_-]+)\/reply$/);
  if (method === 'POST' && replyMatch) {
    req.params.id = replyMatch[1];
    return handleReminderReply(req, res);
  }

  // 6. GET /patient/:id/reminders
  const remindersMatch = pathname.match(/^\/patient\/([a-zA-Z0-9_-]+)\/reminders$/);
  if (method === 'GET' && remindersMatch) {
    req.params.id = remindersMatch[1];
    return handleGetPatientReminders(req, res);
  }

  // 7. POST /consent
  if (method === 'POST' && pathname === '/consent') {
    return handleRecordConsent(req, res);
  }

  // 7b. POST /api/voice/transcribe-wisprflow (Wispr Flow Voice Interface)
  if (method === 'POST' && pathname === '/api/voice/transcribe-wisprflow') {
    const { audio, context } = req.body;
    wisprFlowService.transcribe(audio, context)
      .then(result => res.json({ success: true, ...result }))
      .catch(err => res.status(500).json({ error: err.message }));
    return;
  }

  // 7c. POST /api/voice/set-wisprflow-key
  if (method === 'POST' && pathname === '/api/voice/set-wisprflow-key') {
    const { apiKey } = req.body;
    wisprFlowService.setApiKey(apiKey);
    return res.json({ success: true, message: 'Wispr Flow API Key configured successfully.' });
  }

  // 8. POST or GET /reset-demo
  if ((method === 'POST' || method === 'GET') && pathname === '/reset-demo') {
    seedDatabase();
    return res.json({
      success: true,
      message: 'Demo database reset to initial seed state (1 ASHA, 2 households, 4 patients, 3 days history).'
    });
  }

  // 9. 404
  res.status(404).json({ error: `Route ${method} ${pathname} not found.` });
}

if (require.main === module) {
  const app = createServer();
  app.listen(PORT, () => {
    console.log(`=================================================`);
    console.log(`  Maata Chalu Backend API running on port ${PORT}`);
    console.log(`  Health: http://localhost:${PORT}/health`);
    console.log(`=================================================`);
  });
}

module.exports = { createServer, handleRequest };
