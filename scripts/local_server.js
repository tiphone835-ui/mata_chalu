// Maata Chalu (మాట చాలు) Unified Local Server
// Serves both the voice-first PWA frontend and REST API on port 3000
// Zero external dependencies - uses native Node.js and SQLite

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const { handleRequest } = require('../backend/server');

const PORT = process.env.PORT || 3000;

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

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // 1. Delegate API routes to backend API router
  const isApiRoute = pathname.startsWith('/asha/') ||
                     pathname.startsWith('/reminder/') ||
                     pathname.startsWith('/patient/') ||
                     pathname.startsWith('/consent') ||
                     pathname.startsWith('/api/') ||
                     pathname === '/health' ||
                     pathname === '/reset-demo';

  if (isApiRoute) {
    return handleRequest(req, res);
  }

  // 2. Serve static files for PWA frontend (check public/ first, then root)
  let reqPath = pathname;
  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';

  const publicFilePath = path.join(__dirname, '..', 'public', reqPath);
  const rootFilePath = path.join(__dirname, '..', reqPath);
  const filePath = (fs.existsSync(publicFilePath) && fs.statSync(publicFilePath).isFile()) ? publicFilePath : rootFilePath;
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found - Maata Chalu');
      } else {
        res.writeHead(500);
        res.end(`Server Error: ${err.code}`);
      }
    } else {
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache'
      });
      res.end(content);
    }
  });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`=================================================`);
    console.log(`  🎙️ Maata Chalu (మాట చాలు) MVP is Running!`);
    console.log(`  Frontend & API URL: http://localhost:${PORT}`);
    console.log(`  Health Check:       http://localhost:${PORT}/health`);
    console.log(`=================================================`);
  });
}

module.exports = server;
