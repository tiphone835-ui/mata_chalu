const path = require('path');
const fs = require('fs');

// Ensure database is in /tmp for Vercel's serverless read-write filesystem
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const BUNDLED_DB = path.join(__dirname, '..', 'backend', 'db', 'maata_chalu.db');
const TMP_DB = path.join('/tmp', 'maata_chalu.db');

if (isServerless && !fs.existsSync(TMP_DB) && fs.existsSync(BUNDLED_DB)) {
  try {
    fs.copyFileSync(BUNDLED_DB, TMP_DB);
  } catch (e) {}
}

const { createServer: createBackendServer } = require('../backend/server');
const backendHandler = createBackendServer();

module.exports = (req, res) => {
  return backendHandler.emit('request', req, res);
};
