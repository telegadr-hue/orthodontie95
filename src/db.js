'use strict';
const fs = require('node:fs');
const Database = require('better-sqlite3');
const config = require('./config');

fs.mkdirSync(config.dataDir, { recursive: true });
fs.mkdirSync(config.mediaDir, { recursive: true });

const db = new Database(config.dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('admin','editor')),
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL,
  original_name TEXT,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  widths TEXT NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  focal TEXT NOT NULL DEFAULT '50% 50%',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT
);
CREATE TABLE IF NOT EXISTS blocks (
  key TEXT PRIMARY KEY,
  published TEXT,
  draft TEXT,
  updated_at TEXT,
  updated_by TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT,
  updated_by TEXT
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','unpublished')),
  published TEXT,
  draft TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT,
  updated_by TEXT
);
CREATE TABLE IF NOT EXISTS faq (
  id INTEGER PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'Général',
  sort INTEGER NOT NULL DEFAULT 100,
  active INTEGER NOT NULL DEFAULT 1,
  verbatim INTEGER NOT NULL DEFAULT 0,
  published TEXT,
  draft TEXT,
  updated_at TEXT,
  updated_by TEXT
);
CREATE TABLE IF NOT EXISTS cases (
  id INTEGER PRIMARY KEY,
  sort INTEGER NOT NULL DEFAULT 100,
  active INTEGER NOT NULL DEFAULT 1,
  published TEXT,
  draft TEXT,
  updated_at TEXT,
  updated_by TEXT
);
CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY,
  youtube_id TEXT NOT NULL,
  title TEXT NOT NULL,
  question TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  placement TEXT NOT NULL DEFAULT 'videos',
  sort INTEGER NOT NULL DEFAULT 100,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS villes (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','unpublished')),
  published TEXT,
  draft TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT,
  updated_by TEXT
);
CREATE TABLE IF NOT EXISTS redirects (
  from_path TEXT PRIMARY KEY,
  to_path TEXT NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  note TEXT
);
CREATE TABLE IF NOT EXISTS chat_usage (
  day TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  fallbacks INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  data TEXT,
  user TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

// Évolutions du schéma (installations existantes)
try { db.exec('ALTER TABLE faq ADD COLUMN public INTEGER NOT NULL DEFAULT 1'); } catch { /* déjà présente */ }
try { db.exec('ALTER TABLE faq ADD COLUMN link TEXT'); } catch { /* déjà présente */ }
db.exec(`CREATE TABLE IF NOT EXISTS chat_log (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  question TEXT NOT NULL,
  answer TEXT,
  source TEXT NOT NULL,
  faq_id INTEGER,
  status TEXT NOT NULL DEFAULT 'new',
  corrected_faq_id INTEGER
)`);
try { db.exec('ALTER TABLE chat_log ADD COLUMN context TEXT'); } catch { /* déjà présente */ }

const J = (s) => (s == null ? null : JSON.parse(s));
const S = (o) => (o == null ? null : JSON.stringify(o));
const now = () => new Date().toISOString();

function logHistory(entity, entityId, action, data, user) {
  db.prepare('INSERT INTO history (entity, entity_id, action, data, user) VALUES (?,?,?,?,?)')
    .run(entity, String(entityId), action, S(data), user || null);
  // Conserver un historique raisonnable
  db.prepare('DELETE FROM history WHERE id NOT IN (SELECT id FROM history ORDER BY id DESC LIMIT 2000)').run();
}

// ---- Réglages (coordonnées du cabinet, etc.)
function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? JSON.parse(row.value) : fallback;
}
function setSetting(key, value, user) {
  db.prepare(`INSERT INTO settings (key, value, updated_at, updated_by) VALUES (?,?,?,?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`)
    .run(key, JSON.stringify(value), now(), user || null);
  logHistory('settings', key, 'update', value, user);
}

// ---- Blocs de contenu (brouillon / publié)
function allBlocks() {
  const out = {};
  for (const r of db.prepare('SELECT * FROM blocks').all()) out[r.key] = { published: J(r.published), draft: J(r.draft), updated_at: r.updated_at, updated_by: r.updated_by };
  return out;
}
function setBlockDraft(key, value, user) {
  db.prepare(`INSERT INTO blocks (key, draft, updated_at, updated_by) VALUES (?,?,?,?)
    ON CONFLICT(key) DO UPDATE SET draft = excluded.draft, updated_at = excluded.updated_at, updated_by = excluded.updated_by`)
    .run(key, S(value), now(), user || null);
}
function seedBlock(key, value) {
  db.prepare('INSERT OR IGNORE INTO blocks (key, published, updated_at) VALUES (?,?,?)').run(key, S(value), now());
}
const publishBlocks = db.transaction((keys, user) => {
  const st = db.prepare('UPDATE blocks SET published = draft, draft = NULL, updated_at = ?, updated_by = ? WHERE key = ? AND draft IS NOT NULL');
  for (const k of keys) {
    const r = db.prepare('SELECT draft FROM blocks WHERE key = ?').get(k);
    if (r && r.draft != null) { st.run(now(), user || null, k); logHistory('block', k, 'publish', J(r.draft), user); }
  }
});
function discardBlocks(keys) {
  const st = db.prepare('UPDATE blocks SET draft = NULL WHERE key = ?');
  db.transaction(() => keys.forEach((k) => st.run(k)))();
}

module.exports = { db, J, S, now, logHistory, getSetting, setSetting, allBlocks, setBlockDraft, seedBlock, publishBlocks, discardBlocks };
