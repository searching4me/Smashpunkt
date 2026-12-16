// Databasen bruker SQLite som er innebygd i Node 24, så ingenting må kompileres.
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const db = new DatabaseSync(process.env.DB_PATH || path.join(__dirname, 'smashpunkt.db'));

// Tabellene opprettes automatisk første gang
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS admins (
    username TEXT PRIMARY KEY, password_hash TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY, date TEXT NOT NULL, time TEXT NOT NULL,
    type TEXT NOT NULL, description TEXT NOT NULL);
`);

module.exports = db;
