// Database layer. Prefers better-sqlite3, falls back to Node's built-in node:sqlite.
// Both drivers expose the same prepare/get/all/run shape, so the rest of the app is driver-agnostic.
const fs = require('node:fs');
const path = require('node:path');

const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'skillswap.db');

function connect() {
  try {
    const Database = require('better-sqlite3');
    const raw = new Database(DB_FILE);
    raw.pragma('journal_mode = WAL');
    raw.pragma('foreign_keys = ON');
    return { raw, driverName: 'better-sqlite3' };
  } catch (err) {
    // Optional dependency missing or native build failed: use the bundled SQLite.
    const { DatabaseSync } = require('node:sqlite');
    const raw = new DatabaseSync(DB_FILE);
    raw.exec('PRAGMA journal_mode = WAL;');
    raw.exec('PRAGMA foreign_keys = ON;');
    return { raw, driverName: 'node:sqlite' };
  }
}

const { raw, driverName } = connect();

const db = {
  prepare: (sql) => raw.prepare(sql),
  exec: (sql) => raw.exec(sql),
  get: (sql, params = []) => raw.prepare(sql).get(...params),
  all: (sql, params = []) => raw.prepare(sql).all(...params),
  run: (sql, params = []) => raw.prepare(sql).run(...params),
  // Small transaction helper so profile + skills save atomically.
  tx(fn) {
    raw.exec('BEGIN');
    try {
      const result = fn();
      raw.exec('COMMIT');
      return result;
    } catch (err) {
      raw.exec('ROLLBACK');
      throw err;
    }
  },
  close: () => raw.close(),
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  department    TEXT NOT NULL DEFAULT '',
  year          TEXT NOT NULL DEFAULT '',
  bio           TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS skills (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE
);

CREATE TABLE IF NOT EXISTS user_skills (
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  type     TEXT NOT NULL CHECK (type IN ('teach', 'learn')),
  PRIMARY KEY (user_id, skill_id, type)
);

CREATE TABLE IF NOT EXISTS requests (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  from_user  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  give_skill TEXT NOT NULL,
  get_skill  TEXT NOT NULL,
  message    TEXT NOT NULL DEFAULT '',
  status     TEXT NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_user_skills_skill ON user_skills(skill_id, type);
CREATE INDEX IF NOT EXISTS idx_requests_to_status ON requests(to_user, status);
CREATE INDEX IF NOT EXISTS idx_requests_from_status ON requests(from_user, status);
`;

db.exec(SCHEMA);

module.exports = { db, driverName, DB_FILE };
