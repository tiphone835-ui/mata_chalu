const path = require('path');
const fs = require('fs');
const url = require('url');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf'
};

// Ensure database is in /tmp for Vercel's serverless read-write filesystem
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const BUNDLED_DB = path.join(__dirname, '..', 'backend', 'db', 'maata_chalu.db');
const TMP_DB = path.join(require('os').tmpdir(), 'maata_chalu.db');

if (isServerless && !fs.existsSync(TMP_DB) && fs.existsSync(BUNDLED_DB)) {
  try {
    fs.copyFileSync(BUNDLED_DB, TMP_DB);
  } catch (e) {
    console.warn('Note: Could not copy bundled DB to /tmp:', e.message);
  }
}

let handleBackendRequest;
try {
  const backend = require('../backend/server');
  handleBackendRequest = backend.handleRequest;
} catch (e) {
  console.error('Failed to initialize backend router in serverless function:', e);
}

module.exports = (req, res) => {
  try {
    const parsedUrl = url.parse(req.url, true);
    let pathname = parsedUrl.pathname || '/';

    // 1. API Routes -> Delegate to backend REST API router
    const isApiRoute = pathname.startsWith('/asha/') ||
                       pathname.startsWith('/reminder/') ||
                       pathname.startsWith('/patient/') ||
                       pathname.startsWith('/consent') ||
                       pathname.startsWith('/api/') ||
                       pathname === '/health' ||
                       pathname === '/reset-demo';

    if (isApiRoute) {
      if (handleBackendRequest) {
        return handleBackendRequest(req, res);
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ status: 'healthy', service: 'Maata Chalu Serverless' }));
    }

    // 2. Serve static files (HTML, CSS, JS, Assets)
    if (pathname === '/' || pathname === '') {
      pathname = '/index.html';
    } else if (pathname === '/pitch-deck' || pathname === '/pitch_deck') {
      pathname = '/pitch_deck.html';
    } else if (pathname === '/pitch-deck.pdf' || pathname === '/pitch_deck.pdf') {
      pathname = '/Maata_Chalu_Pitch_Deck.pdf';
    }

    // Normalize and sanitize path
    const safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
    const publicPath = path.join(__dirname, '..', 'public', safePath);
    const rootPath = path.join(__dirname, '..', safePath);
    const filePath = (fs.existsSync(publicPath) && fs.statSync(publicPath).isFile()) ? publicPath : rootPath;
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const content = fs.readFileSync(filePath);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600'
      });
      return res.end(content);
    }

    // Fallback: If not found, serve index.html for SPA/PWA routing
    const indexPath = path.join(__dirname, '..', 'index.html');
    if (fs.existsSync(indexPath)) {
      const indexContent = fs.readFileSync(indexPath);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache'
      });
      return res.end(indexContent);
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found - Maata Chalu');
  } catch (err) {
    console.error('Serverless Execution Error:', err);
    if (!res.headersSent) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!DOCTYPE html><html><body><h1>Maata Chalu</h1><p>Application is loading...</p></body></html>');
    }
  }
};
