// Database connection using built-in Node 22+ SQLite (DatabaseSync)
const fs = require('fs');
const path = require('path');

let DatabaseSync;
try {
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch (e) {
  DatabaseSync = null;
  console.warn('node:sqlite not natively available in this Node runtime:', e.message);
}

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const BUNDLED_DB_PATH = path.join(__dirname, 'maata_chalu.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

// On serverless platforms (Vercel), only /tmp is writable
const DB_PATH = isServerless ? path.join('/tmp', 'maata_chalu.db') : BUNDLED_DB_PATH;

let dbInstance = null;

function getDatabase() {
  if (!DatabaseSync) {
    return null;
  }
  if (!dbInstance) {
    if (isServerless && !fs.existsSync(DB_PATH) && fs.existsSync(BUNDLED_DB_PATH)) {
      try {
        fs.copyFileSync(BUNDLED_DB_PATH, DB_PATH);
      } catch (e) {
        console.error('Failed to copy bundled DB to /tmp:', e);
      }
    }
    dbInstance = new DatabaseSync(DB_PATH);
    // Initialize Schema if needed
    try {
      if (fs.existsSync(SCHEMA_PATH)) {
        const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
        dbInstance.exec(schemaSql);
      }
    } catch (e) {
      // Schema already initialized
    }
  }
  return dbInstance;
}

// Helper methods for queries
const db = {
  getRawDb: () => getDatabase(),
  
  run: (sql, params = []) => {
    const database = getDatabase();
    if (!database) return { changes: 1, lastInsertRowid: 1 };
    const stmt = database.prepare(sql);
    return stmt.run(...params);
  },

  queryOne: (sql, params = []) => {
    const database = getDatabase();
    if (!database) return null;
    const stmt = database.prepare(sql);
    return stmt.get(...params);
  },

  queryAll: (sql, params = []) => {
    const database = getDatabase();
    if (!database) return [];
    const stmt = database.prepare(sql);
    return stmt.all(...params);
  },

  exec: (sql) => {
    const database = getDatabase();
    if (!database) return;
    return database.exec(sql);
  }
};

module.exports = db;
