// Database connection using built-in Node 22+ SQLite (DatabaseSync)
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const BUNDLED_DB_PATH = path.join(__dirname, 'maata_chalu.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

// On serverless platforms (Vercel), only /tmp is writable
const DB_PATH = isServerless ? path.join('/tmp', 'maata_chalu.db') : BUNDLED_DB_PATH;

let dbInstance = null;

function getDatabase() {
  if (!dbInstance) {
    if (isServerless && !fs.existsSync(DB_PATH) && fs.existsSync(BUNDLED_DB_PATH)) {
      try {
        fs.copyFileSync(BUNDLED_DB_PATH, DB_PATH);
      } catch (e) {
        console.error('Failed to copy bundled DB to /tmp:', e);
      }
    }
    dbInstance = new DatabaseSync(DB_PATH);
    // Initialize Schema
    try {
      const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
      dbInstance.exec(schemaSql);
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
    const stmt = database.prepare(sql);
    return stmt.run(...params);
  },

  queryOne: (sql, params = []) => {
    const database = getDatabase();
    const stmt = database.prepare(sql);
    return stmt.get(...params);
  },

  queryAll: (sql, params = []) => {
    const database = getDatabase();
    const stmt = database.prepare(sql);
    return stmt.all(...params);
  },

  exec: (sql) => {
    const database = getDatabase();
    return database.exec(sql);
  }
};

module.exports = db;
