// Database connection using built-in Node 22+ SQLite (DatabaseSync)
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'maata_chalu.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let dbInstance = null;

function getDatabase() {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    // Initialize Schema
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    dbInstance.exec(schemaSql);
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
