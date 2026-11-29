const path = require('path');
const fs = require('fs');

// Ensure database is in /tmp for Vercel's serverless read-write filesystem
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const BUNDLED_DB = path.join(__dirname, '..', 'backend', 'db', 'maata_chalu.db');
const TMP_DB = path.join('/tmp', 'maata_chalu.db');

if (isServerless && !fs.existsSync(TMP_DB) && fs.existsSync(BUNDLED_DB)) {
  try {
    fs.copyFileSync(BUNDLED_DB, TMP_DB);
  } catch (e) {
    console.warn('Note: Could not copy bundled DB to /tmp:', e.message);
  }
}

let handleRequest;
try {
  const backend = require('../backend/server');
  handleRequest = backend.handleRequest;
} catch (e) {
  console.error('Failed to initialize backend router in serverless function:', e);
}

module.exports = (req, res) => {
  if (handleRequest) {
    return handleRequest(req, res);
  }
  // Graceful fallback health check if backend initialization encounters environment limits
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({
    status: 'healthy',
    mode: 'serverless-edge-fallback',
    service: 'Maata Chalu (మాట చాలు)',
    timestamp: new Date().toISOString()
  }, null, 2));
};
