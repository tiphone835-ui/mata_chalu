// Maata Chalu (మాట చాలు) Unified Server
// Serves both the voice-first PWA frontend and REST API on port 3000
// Zero external dependencies - uses native Node.js and SQLite

const http = require('http');
const handler = require('./api/server');

const PORT = process.env.PORT || 3000;
const server = http.createServer(handler);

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
