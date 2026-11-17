'use strict';
const path = require('node:path');
const crypto = require('node:crypto');

function bool(v, def = false) {
  if (v === undefined || v === '') return def;
  return /^(1|true|yes|oui|on)$/i.test(String(v).trim());
}
function int(v, def) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : def;
}

const isProd = process.env.NODE_ENV === 'production';
const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));

let sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  if (isProd) console.warn('[config] SESSION_SECRET manquant : secret temporaire généré (les sessions seront perdues au redémarrage).');
  sessionSecret = crypto.randomBytes(32).toString('hex');
}

module.exports = {
  isProd,
  port: int(process.env.PORT, 3000),
  dataDir,
  dbFile: path.join(dataDir, 'cabinet.sqlite'),
  mediaDir: path.join(dataDir, 'media'),
  siteUrl: (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  indexing: bool(process.env.SITE_INDEXING, false),
  canonicalHost: (process.env.CANONICAL_HOST || '').trim().toLowerCase(),
  sessionSecret,
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || '',
  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    base: (process.env.GROQ_API_BASE || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    fallbackModel: process.env.GROQ_FALLBACK_MODEL || 'llama-3.1-8b-instant',
    timeoutMs: int(process.env.GROQ_TIMEOUT_MS, 15000),
  },
  chat: {
    dailyLimit: int(process.env.CHAT_DAILY_LIMIT, 600),
    perMinute: int(process.env.CHAT_PER_MINUTE_LIMIT, 20),
    perIpHourly: int(process.env.CHAT_PER_IP_HOURLY, 12),
  },
  assetVersion: process.env.RENDER_GIT_COMMIT ? process.env.RENDER_GIT_COMMIT.slice(0, 8) : String(Date.now()).slice(-8),
};
