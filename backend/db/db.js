// Database connection using built-in Node 22+ SQLite (DatabaseSync)
const fs = require('fs');
const path = require('path');
const os = require('os');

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

// Use os.tmpdir() for serverless platforms (writable /tmp)
const TMP_DIR = os.tmpdir();
const DB_PATH = isServerless ? path.join(TMP_DIR, 'maata_chalu.db') : BUNDLED_DB_PATH;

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
        console.warn('Note: Could not copy bundled DB to tmpdir:', e.message);
      }
    }
    
    // Attempt to open file DB, fallback to in-memory SQLite if filesystem is read-only
    try {
      dbInstance = new DatabaseSync(DB_PATH);
    } catch (e) {
      console.warn('Falling back to in-memory SQLite database:', e.message);
      try {
        dbInstance = new DatabaseSync(':memory:');
      } catch (e2) {
        dbInstance = null;
      }
    }

    // Initialize Schema if needed
    if (dbInstance) {
      try {
        if (fs.existsSync(SCHEMA_PATH)) {
          const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
          dbInstance.exec(schemaSql);
        }
      } catch (e) {
        // Schema already initialized
      }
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
