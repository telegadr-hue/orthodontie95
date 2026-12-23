'use strict';
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const config = require('./src/config');
require('./src/prebuilt').restorePrebuilt();
const { db } = require('./src/db');
const { seed } = require('./src/seed');
const auth = require('./src/auth');
const store = require('./src/store');
const views = require('./src/views/pages');

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.get('/healthz', (_req, res) => res.set('Cache-Control', 'no-store').type('text').send('ok'));

// Pendant la préparation des données au démarrage, le serveur répond déjà (Render et les services
// de surveillance ne voient plus un site muet) : les pages renvoient un 503 « démarrage » de quelques secondes.
let ready = false;
app.use((req, res, next) => {
  if (ready) return next();
  res.status(503).set('Retry-After', '10').type('html').send('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="8"><title>Démarrage…</title><p style="font:16px system-ui;margin:40px">Le site redémarre, il sera disponible dans quelques secondes.</p>');
});

// Nom de domaine canonique (ex. www → sans www) en 301
app.use((req, res, next) => {
  if (config.canonicalHost && req.hostname && req.hostname !== config.canonicalHost && !req.hostname.endsWith('.onrender.com')) {
    return res.redirect(301, `https://${config.canonicalHost}${req.originalUrl}`);
  }
  next();
});

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'img-src': ["'self'", 'data:', 'https://i.ytimg.com'],
      'frame-src': ['https://www.youtube-nocookie.com'],
      'script-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'"],
      'font-src': ["'self'"],
      'connect-src': ["'self'"],
      'form-action': ["'self'"],
      'frame-ancestors': ["'self'"],
      'upgrade-insecure-requests': config.isProd ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  strictTransportSecurity: config.isProd ? { maxAge: 31536000 } : false,
}));
app.use(compression());

if (!config.indexing) app.use((_req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });

// Fichiers statiques
const long = { maxAge: '365d', immutable: true };
app.use('/media', express.static(config.mediaDir, { ...long, fallthrough: false }));
for (const pkg of ['@fontsource-variable/inter-tight', '@fontsource/instrument-serif', '@fontsource/cormorant-garamond']) {
  app.use('/fonts', express.static(path.join(__dirname, 'node_modules', pkg, 'files'), long));
}
app.use('/fonts', express.static(path.join(__dirname, 'node_modules/@fontsource-variable/inter/files'), long));
app.use('/vendor/trix', express.static(path.join(__dirname, 'node_modules/trix/dist'), { maxAge: '30d' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: config.isProd ? '30d' : 0 }));

// Redirections permanentes (anciennes URL)
const redirectStmt = db.prepare('SELECT to_path FROM redirects WHERE from_path = ?');
const hitStmt = db.prepare('UPDATE redirects SET hits = hits + 1 WHERE from_path = ?');
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  let p = req.path;
  try { p = decodeURIComponent(p); } catch { /* garder brut */ }
  const r = redirectStmt.get(p) || redirectStmt.get(p.replace(/\/+$/, '')) || redirectStmt.get(req.originalUrl);
  if (r) { hitStmt.run(p); return res.redirect(301, r.to_path); }
  // Barre oblique finale → sans
  if (p.length > 1 && p.endsWith('/') && !p.startsWith('/admin')) return res.redirect(301, p.replace(/\/+$/, '') + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''));
  next();
});

app.use(cookieParser());
app.use(auth.loadUser);

app.use('/admin', require('./src/routes/admin'));
app.use(require('./src/routes/public'));

app.use((req, res) => {
  res.status(404).type('html').send(String(views.notFound({ practice: store.practice() })));
});
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  console.error(err);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).send('Fichier trop volumineux (25 Mo maximum).');
  res.status(err.status || 500).send('Une erreur est survenue. Réessayez dans un instant.');
});

app.listen(config.port, () => console.log(`[démarrage] http://localhost:${config.port} — indexation ${config.indexing ? 'ACTIVÉE' : 'désactivée'}`));
(async () => {
  const t = Date.now();
  await seed();
  ready = true;
  console.log(`[démarrage] données prêtes en ${Date.now() - t} ms (${config.dataDir})`);
})().catch((e) => { console.error(e); process.exit(1); });

module.exports = app;
