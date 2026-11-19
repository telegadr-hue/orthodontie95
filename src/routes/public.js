'use strict';
const express = require('express');
const config = require('../config');
const { db } = require('../db');
const store = require('../store');
const { pages, treatmentKeys } = require('../content');
const views = require('../views/pages');
const chat = require('../chat');
const stats = require('../stats');

const router = express.Router();

// Contexte commun : coordonnées + mode aperçu (réservé aux personnes connectées)
router.use((req, res, next) => {
  req.ctx = { practice: store.practice(), preview: !!(req.user && 'apercu' in req.query) };
  if (req.ctx.preview) res.set('Cache-Control', 'no-store');
  next();
});

const send = (res, page) => res.type('html').send(String(page));

const routes = {
  accueil: (ctx) => views.home(ctx),
  cabinet: (ctx) => views.cabinet(ctx),
  traitements: (ctx) => views.traitements(ctx),
  parcours: (ctx) => views.parcours(ctx),
  honoraires: (ctx) => views.honoraires(ctx),
  avantapres: (ctx) => views.avantApres(ctx),
  videos: (ctx) => views.videosPage(ctx),
  blog: (ctx) => views.blogIndex(ctx),
  faq: (ctx) => views.faqPage(ctx),
  contact: (ctx) => views.contact(ctx),
  urgences: (ctx) => views.urgences(ctx),
  premiere: (ctx) => views.premiere(ctx),
  mentions: (ctx) => views.simple(ctx, 'mentions'),
  confidentialite: (ctx) => views.simple(ctx, 'confidentialite'),
};
for (const k of treatmentKeys) routes[k] = (ctx) => views.treatment(ctx, k);

for (const [key, fn] of Object.entries(routes)) {
  router.get(pages[key].path, (req, res) => send(res, fn(req.ctx)));
}

router.get('/blog/:slug', (req, res, next) => {
  const post = store.postBySlug(req.params.slug, req.ctx.preview);
  if (!post) return next();
  send(res, views.blogPost(req.ctx, post));
});
// Pages « Orthodontiste à <ville> »
router.get('/:slug', (req, res, next) => {
  if (!/^orthodontiste-[a-z0-9-]+$/.test(req.params.slug)) return next();
  const v = store.villeBySlug(req.params.slug, req.ctx.preview);
  if (!v) return next();
  send(res, views.villePage(req.ctx, v));
});
// Anciennes URL d'articles Wix : /post/<slug>
router.get('/post/:slug', (req, res) => res.redirect(301, `/blog/${encodeURIComponent(req.params.slug)}`));

// ---------------------------------------------------------------- Bulle Q
router.post('/api/chat', express.json({ limit: '8kb' }), async (req, res) => {
  try {
    const out = await chat.answer(req.body?.message, req.body?.history, { ip: req.ip, log: true });
    delete out.logId;
    res.set('Cache-Control', 'no-store').json(out);
  } catch (e) {
    console.error('[chat]', e);
    res.status(200).json({ fallback: true, reason: 'unavailable' });
  }
});

// ---------------------------------------------------------------- Mesure d'audience (sans cookie)
router.post('/api/s', express.text({ type: '*/*', limit: '2kb' }), (req, res) => {
  try {
    const body = JSON.parse(req.body || '{}');
    stats.collect(body, { ua: req.get('user-agent') || '', ip: req.ip, host: req.hostname, isTeam: !!req.user });
  } catch { /* signal invalide : ignoré */ }
  res.status(204).end();
});

// ---------------------------------------------------------------- SEO
router.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  if (!config.indexing) return res.send('User-agent: *\nDisallow: /\n');
  res.send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
});

router.get('/sitemap.xml', (req, res) => {
  const lastmod = (key) => db.prepare("SELECT MAX(updated_at) AS d FROM blocks WHERE key LIKE ?").get(`${key}.%`)?.d;
  const urls = Object.entries(pages).map(([k, p]) => ({ loc: p.path, lastmod: lastmod(k), priority: k === 'accueil' ? '1.0' : (treatmentKeys.includes(k) || ['traitements', 'parcours', 'contact', 'honoraires'].includes(k)) ? '0.8' : '0.5' }));
  for (const v of store.publishedVilles()) urls.push({ loc: `/${v.slug}`, lastmod: v.updated_at || v.published_at, priority: '0.7' });
  for (const post of store.publishedPosts()) urls.push({ loc: `/blog/${post.slug}`, lastmod: post.updated_at || post.published_at, priority: '0.6' });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${config.siteUrl}${u.loc}</loc>${u.lastmod ? `<lastmod>${String(u.lastmod).slice(0, 10)}</lastmod>` : ''}<priority>${u.priority}</priority></url>`).join('\n')}\n</urlset>\n`;
  res.type('application/xml').send(xml);
});

module.exports = router;
