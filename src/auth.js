'use strict';
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const config = require('./config');
const { db } = require('./db');

const COOKIE = 'cab_session';
const TTL_MS = 14 * 24 * 3600 * 1000;
const hash = (s) => crypto.createHmac('sha256', config.sessionSecret).update(s).digest('hex');

function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(24).toString('base64url');
  db.prepare('INSERT INTO sessions (id, user_id, csrf, expires_at) VALUES (?,?,?,?)').run(hash(token), userId, csrf, Date.now() + TTL_MS);
  db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(userId);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: config.isProd, maxAge: TTL_MS, path: '/' });
}

function destroySession(req, res) {
  const token = req.cookies?.[COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE id = ?').run(hash(token));
  res.clearCookie(COOKIE, { path: '/' });
}

/** Charge l'utilisateur connecté (si cookie valide) dans req.user / req.csrf */
function loadUser(req, _res, next) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    const row = db.prepare(`SELECT s.csrf, s.expires_at, u.id, u.email, u.name, u.role, u.active, u.must_change_password
      FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`).get(hash(token));
    if (row && row.expires_at > Date.now() && row.active) {
      req.user = { id: row.id, email: row.email, name: row.name, role: row.role, mustChange: !!row.must_change_password };
      req.csrf = row.csrf;
    }
  }
  if (Math.random() < 0.01) db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  next();
}

function requireUser(req, res, next) {
  if (!req.user) {
    if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Session expirée, reconnectez-vous.' });
    return res.redirect(`/admin/connexion?suite=${encodeURIComponent(req.originalUrl)}`);
  }
  if (req.user.mustChange && !['/mon-compte', '/deconnexion'].includes(req.path)) return res.redirect('/admin/mon-compte?premiere=1');
  next();
}
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).send('Réservé aux administrateurs.');
  next();
}

function checkCsrf(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const sent = req.body?._csrf || req.get('x-csrf-token');
  if (!req.csrf || !sent || sent.length !== req.csrf.length || !crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(req.csrf))) {
    return res.status(403).send('Jeton de sécurité invalide. Rechargez la page et réessayez.');
  }
  next();
}

// Limitation des tentatives de connexion
const attempts = new Map();
function loginAllowed(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < 15 * 60_000);
  attempts.set(ip, list);
  return list.length < 10;
}
function loginFailed(ip) { (attempts.get(ip) || attempts.set(ip, []).get(ip)).push(Date.now()); }

function verify(email, password) {
  const u = db.prepare('SELECT * FROM users WHERE email = ? AND active = 1').get(String(email || '').trim().toLowerCase());
  // Comparaison même si l'utilisateur n'existe pas (temps constant approximatif)
  const ok = bcrypt.compareSync(String(password || ''), u ? u.password_hash : '$2a$11$abcdefghijklmnopqrstuuK2rPYZ9rL1R9cYc5o0V9wZr3d5pX1uS');
  return ok && u ? u : null;
}
const hashPassword = (pw) => bcrypt.hashSync(pw, 11);

module.exports = { createSession, destroySession, loadUser, requireUser, requireAdmin, checkCsrf, loginAllowed, loginFailed, verify, hashPassword };
