'use strict';
const express = require('express');
const multer = require('multer');
const config = require('../config');
const { db, J, S, now, logHistory, getSetting, setSetting, allBlocks, setBlockDraft, publishBlocks, discardBlocks } = require('../db');
const auth = require('../auth');
const media = require('../media');
const store = require('../store');
const chat = require('../chat');
const statsLib = require('../stats');
const { pages } = require('../content');
const { randomPassword } = require('../seed');
const { html, raw } = require('../html');
const A = require('../views/admin');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: media.MAX_UPLOAD, files: 20 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp|avif|gif|tiff)$/.test(file.mimetype)),
});

router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });
router.use(express.urlencoded({ extended: false, limit: '2mb' }));
router.use((req, res, next) => (req.method === 'POST' ? upload.any()(req, res, next) : next()));

const FLASH = {
  saved: 'Brouillon enregistré. Il n’est pas encore visible sur le site.',
  published: 'Publié : la modification est en ligne.',
  discarded: 'Modifications non publiées annulées.',
  unpublished: 'Retiré du site. Le contenu reste disponible ici.',
  deleted: 'Supprimé.',
  settings: 'Coordonnées enregistrées : elles sont à jour partout sur le site.',
  password: 'Mot de passe modifié.',
  uploaded: 'Photo(s) ajoutée(s).',
  created: 'Créé.',
  toggled: 'Statut modifié.',
  learned: 'Correction enregistrée : Q utilisera cette réponse pour les prochaines questions semblables.',
};

function render(req, res, title, active, body, opts = {}) {
  const code = req.query.ok;
  const flash = opts.flash || (code && FLASH[code] ? { type: 'ok', text: FLASH[code] } : null);
  res.status(opts.status || 200).type('html').send(String(A.adminLayout({ title, user: req.user, active, body, flash, csrf: req.csrf, wide: opts.wide })));
}
const who = (req) => req.user?.name || req.user?.email || 'inconnu';
const files = (req) => Object.fromEntries((req.files || []).map((f) => [f.fieldname, f]));
const library = () => db.prepare('SELECT * FROM media ORDER BY id DESC').all().map((m) => ({ ...m, widths: JSON.parse(m.widths) }));

async function readImage(req, name, fileMap) {
  if (req.body[`${name}__remove`]) return null;
  const alt = String(req.body[`${name}__alt`] || '').trim();
  const f = fileMap[`${name}__file`];
  if (f && f.size) {
    const m = await media.ingest(f.buffer, { name: f.originalname, alt, user: who(req) });
    return { id: m.id, alt };
  }
  const chosen = req.body[`${name}__id`] || req.body[`${name}__current`];
  return chosen ? { id: Number(chosen), alt } : null;
}
function readRows(req, name, ncols) {
  const cols = [];
  for (let i = 0; i < ncols; i++) { const v = req.body[`${name}__c${i}`]; cols.push(v === undefined ? [] : Array.isArray(v) ? v : [v]); }
  const n = Math.max(...cols.map((c) => c.length));
  const rows = [];
  for (let r = 0; r < n; r++) { const row = cols.map((c) => String(c[r] || '').trim()); if (row.some(Boolean)) rows.push(row); }
  return rows;
}

// ================================================================ Connexion
router.get('/connexion', (req, res) => {
  if (req.user) return res.redirect('/admin');
  res.type('html').send(String(A.adminLayout({ title: 'Connexion', body: loginForm(req.query.erreur, req.query.suite) })));
});
function loginForm(err, suite) {
  return html`<form class="a-login-card" method="post" action="/admin/connexion">
    <p class="a-login-brand">Wanono &amp; Telegat</p>
    <h1>Espace cabinet</h1>
    ${err ? html`<p class="a-flash a-flash-error" role="alert">${err === 'trop' ? 'Trop de tentatives. Réessayez dans 15 minutes.' : 'E-mail ou mot de passe incorrect.'}</p>` : ''}
    <input type="hidden" name="suite" value="${suite || ''}">
    <div class="a-field"><label for="email">E-mail</label><input id="email" name="email" type="email" autocomplete="username" required></div>
    <div class="a-field"><label for="password">Mot de passe</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>
    <button class="a-btn a-btn-block" type="submit">Se connecter</button>
    <p class="a-help">Mot de passe oublié ? Demandez à un administrateur du cabinet de le réinitialiser.</p>
  </form>`;
}
router.post('/connexion', (req, res) => {
  if (!auth.loginAllowed(req.ip)) return res.redirect('/admin/connexion?erreur=trop');
  const u = auth.verify(req.body.email, req.body.password);
  if (!u) { auth.loginFailed(req.ip); return res.redirect('/admin/connexion?erreur=1'); }
  auth.createSession(res, u.id);
  const suite = String(req.body.suite || '');
  res.redirect(suite.startsWith('/admin') && !suite.startsWith('//') ? suite : '/admin');
});

// Tout le reste nécessite une session
router.use(auth.requireUser, auth.checkCsrf);

router.post('/deconnexion', (req, res) => { auth.destroySession(req, res); res.redirect('/admin/connexion'); });

router.get('/mon-compte', (req, res) => {
  render(req, res, 'Mon mot de passe', '', html`<h1>Mon mot de passe</h1>
  ${req.query.premiere ? html`<p class="a-flash a-flash-warn">Première connexion : choisissez votre mot de passe personnel.</p>` : ''}
  ${req.query.erreur ? html`<p class="a-flash a-flash-error">${req.query.erreur === 'court' ? 'Le mot de passe doit contenir au moins 10 caractères.' : 'Les deux mots de passe ne correspondent pas.'}</p>` : ''}
  <form class="a-card a-form-narrow" method="post">${A.csrfField(req.csrf)}
    ${A.field('password', 'Nouveau mot de passe (10 caractères minimum)', '', { type: 'password', required: true })}
    ${A.field('password2', 'Confirmer le mot de passe', '', { type: 'password', required: true })}
    <button class="a-btn" type="submit">Enregistrer</button>
  </form>`);
});
router.post('/mon-compte', (req, res) => {
  const pw = String(req.body.password || '');
  if (pw.length < 10) return res.redirect('/admin/mon-compte?erreur=court');
  if (pw !== req.body.password2) return res.redirect('/admin/mon-compte?erreur=diff');
  db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?').run(auth.hashPassword(pw), req.user.id);
  res.redirect('/admin?ok=password');
});

// ================================================================ Tableau de bord
router.get('/', (req, res) => {
  const checklist = getSetting('checklist', []);
  const usage = db.prepare('SELECT * FROM chat_usage WHERE day = ?').get(chat.today()) || { count: 0, fallbacks: 0 };
  const pendingPages = db.prepare('SELECT COUNT(*) n FROM blocks WHERE draft IS NOT NULL').get().n;
  const drafts = db.prepare("SELECT COUNT(*) n FROM posts WHERE status = 'draft' OR draft IS NOT NULL").get().n;
  const faqDrafts = db.prepare('SELECT COUNT(*) n FROM faq WHERE draft IS NOT NULL').get().n;
  const toReview = db.prepare("SELECT COUNT(*) n FROM chat_log WHERE status = 'new'").get().n;
  render(req, res, 'Tableau de bord', 'dashboard', html`
  <h1>Bonjour ${req.user.name.split(' ')[0]}</h1>
  <p class="a-lead">Que souhaitez-vous faire ?</p>
  <div class="a-actions-grid">
    <a class="a-action" href="/admin/blog/nouveau"><strong>Écrire un article</strong><span>Blog : brouillon, aperçu, publication</span></a>
    <a class="a-action" href="/admin/coordonnees"><strong>Modifier les horaires</strong><span>Téléphone, adresse, accès, Doctolib</span></a>
    <a class="a-action" href="/admin/faq"><strong>Corriger une réponse de la bulle</strong><span>FAQ et test de l’assistant Q</span></a>
    <a class="a-action" href="/admin/pages"><strong>Changer un texte ou une photo</strong><span>Toutes les pages du site</span></a>
  </div>
  ${toReview ? html`<section class="a-card a-highlight"><h2>Bulle Q</h2><p><a href="/admin/conversations">${toReview} conversation(s) à relire</a> : corrigez une réponse et Q l’utilisera pour les prochaines questions.</p></section>` : ''}
  ${pendingPages || drafts || faqDrafts ? html`<section class="a-card"><h2>En attente de publication</h2><ul class="a-plain">
    ${pendingPages ? html`<li><a href="/admin/pages">${pendingPages} champ(s) de page modifié(s) non publié(s)</a></li>` : ''}
    ${drafts ? html`<li><a href="/admin/blog">${drafts} article(s) en brouillon</a></li>` : ''}
    ${faqDrafts ? html`<li><a href="/admin/faq">${faqDrafts} réponse(s) de FAQ en brouillon</a></li>` : ''}
  </ul></section>` : ''}
  <section class="a-card">
    <h2>À valider avant la mise en ligne</h2>
    <form method="post" action="/admin/checklist" class="a-checklist">${A.csrfField(req.csrf)}
      ${checklist.map((c) => html`<label class="a-check-row"><input type="checkbox" name="done" value="${c.id}"${c.done ? raw(' checked') : ''}> <span>${c.label}</span></label>`)}
      <button class="a-btn a-btn-secondary" type="submit">Enregistrer la liste</button>
    </form>
  </section>
  ${(() => { const r7 = statsLib.report(7); return html`<section class="a-card"><h2>7 derniers jours</h2><p>${fr(r7.visits.now)} visite(s) · ${fr(r7.rdv.now)} clic(s) « Prendre rendez-vous » · ${fr(r7.calls.now)} appel(s) depuis le site. <a href="/admin/statistiques">Voir les statistiques</a></p></section>`; })()}
  <section class="a-card"><h2>Bulle Q aujourd’hui</h2>
    <p>${usage.count} réponse(s) générée(s) sur ${config.chat.dailyLimit} autorisées · ${usage.fallbacks} affichage(s) du mode de secours.
    ${config.groq.apiKey ? '' : html`<br><strong>Clé Groq non configurée :</strong> seules les réponses officielles mot pour mot sont données.`}</p>
  </section>`);
});
router.post('/checklist', (req, res) => {
  const done = new Set([].concat(req.body.done || []));
  setSetting('checklist', getSetting('checklist', []).map((c) => ({ ...c, done: done.has(c.id) })), who(req));
  res.redirect('/admin?ok=published');
});

// ================================================================ Statistiques (mesure d'audience sans cookie)
const PERIODS = [[7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '12 mois']];
function pathLabel(path) {
  const entry = Object.values(pages).find((p) => p.path === path);
  if (entry) return entry.nav || entry.title;
  const m = String(path).match(/^\/blog\/(.+)$/);
  if (m) { const r = db.prepare('SELECT published FROM posts WHERE slug = ?').get(m[1]); const d = r && J(r.published); return d ? `Blog : ${d.title}` : path; }
  return path;
}
router.get('/statistiques', (req, res) => {
  const days = PERIODS.some(([d]) => d === Number(req.query.periode)) ? Number(req.query.periode) : 30;
  const r = statsLib.report(days);
  const rate = r.visits.now ? `${(Math.round((r.rdv.now / r.visits.now) * 1000) / 10).toLocaleString('fr-FR')} %` : '—';
  const rdvByPage = new Map(r.rdvByPage.map((x) => [x.k, x.n]));
  const mobile = r.devices.find((d) => d.k === 'Mobile')?.n || 0;
  const devTotal = r.devices.reduce((a, d) => a + d.n, 0);
  const videoTitles = new Map(db.prepare('SELECT youtube_id, title FROM videos').all().map((v) => [v.youtube_id, v.title]));
  const topicLabel = (k) => (pages[k] ? (pages[k].nav || pages[k].title) : 'Autres sujets');
  const outcomes = Object.fromEntries(r.outcomes.map((o) => [o.k, o.n]));
  render(req, res, 'Statistiques', 'stats', html`
  <div class="a-head-row"><h1>Statistiques</h1>
    <nav class="a-tabs" aria-label="Période">${PERIODS.map(([d, l]) => html`<a href="?periode=${d}"${d === days ? raw(' aria-current="page"') : ''}>${l}</a>`)}</nav></div>
  <p class="a-lead">Mesure d’audience anonyme : aucun cookie, aucune adresse IP conservée, les visites de l’équipe connectée ne sont pas comptées. Données conservées 25 mois.</p>
  <div class="a-kpis">
    ${A.kpiTile('Visites', r.visits)}
    ${A.kpiTile('Clics « Prendre rendez-vous »', r.rdv)}
    ${A.kpiTile('Taux de clic rendez-vous', r.rdv, { value: rate, noDelta: true, sub: 'clics rendez-vous / visites' })}
    ${A.kpiTile('Appels depuis le site', r.calls)}
    ${A.kpiTile('Questions posées à Q', r.questions, { sub: r.questions.now ? `${fr(outcomes['sans réponse'] || 0)} sans réponse` : null })}
    ${A.kpiTile('Pages vues', r.views)}
  </div>
  <section class="a-card">${A.barChart(r.dailyVisits, { title: 'Visites par jour', unit: 'visites' })}</section>
  <section class="a-card">${A.barChart(r.dailyRdv, { title: 'Clics « Prendre rendez-vous » par jour', unit: 'clics' })}</section>
  <div class="a-cols-2">
    <section class="a-card"><h2>Pages les plus vues</h2>
      ${A.rankList(r.pages.map((x) => ({ label: pathLabel(x.k), n: x.n, extra: rdvByPage.get(x.k) ? `${fr(rdvByPage.get(x.k))} clic(s) RDV` : '' })), { limit: 10 })}</section>
    <section class="a-card"><h2>D’où viennent les visiteurs ?</h2>
      ${A.rankList(r.sources.map((x) => ({ label: x.k, n: x.n })))}
      <p class="a-help">${devTotal ? `${Math.round((mobile / devTotal) * 100)} % des visites sur mobile.` : ''}</p></section>
  </div>
  <div class="a-cols-2">
    <section class="a-card"><h2>Où clique-t-on sur « Prendre rendez-vous » ?</h2>
      ${A.rankList(r.zones.map((x) => ({ label: x.k, n: x.n })))}</section>
    <section class="a-card"><h2>Sujets des questions à Q</h2>
      ${A.rankList(r.topics.map((x) => ({ label: topicLabel(x.k), n: x.n })))}
      <p class="a-help">${r.questions.now ? `Réponses officielles : ${fr(outcomes.officielle || 0)} · rédigées par Q : ${fr(outcomes['rédigée'] || 0)} · sans réponse : ${fr(outcomes['sans réponse'] || 0)}. ` : ''}<a href="/admin/conversations">Relire les conversations</a></p></section>
  </div>
  <div class="a-cols-2">
    <section class="a-card"><h2>Vidéos lancées</h2>${A.rankList(r.videos.map((x) => ({ label: videoTitles.get(x.k) || x.k, n: x.n })))}</section>
    <section class="a-card"><h2>Autres actions</h2><ul class="a-plain">
      <li>Ouvertures de la bulle Q : <strong>${fr(r.qopen)}</strong></li>
      <li>Impressions de la check-list « Préparer ma première consultation » : <strong>${fr(r.prints)}</strong></li>
      <li>Appels par endroit : ${r.callZones.length ? r.callZones.map((z) => `${z.k} (${fr(z.n)})`).join(', ') : '—'}</li>
    </ul></section>
  </div>`, { wide: true });
});
const fr = (n) => new Intl.NumberFormat('fr-FR').format(n);

// ================================================================ Coordonnées
router.get('/coordonnees', (req, res) => {
  const p = store.practice();
  render(req, res, 'Coordonnées & horaires', 'coordonnees', html`
  <h1>Coordonnées & horaires</h1>
  <p class="a-lead">Ces informations sont reprises partout : en-tête, pied de page, page Accès, Google, bulle Q et réponses de la FAQ.</p>
  <form method="post" class="a-form">${A.csrfField(req.csrf)}
    <section class="a-card"><h2>Horaires</h2>
      <div class="a-hours">${p.hours.map((h, i) => A.field(`hour_${i}`, h.day, h.text, { help: i === 0 ? 'Format conseillé : « 9h – 19h », « Fermé » ou « Sur rendez-vous ».' : null }))}</div>
      ${A.field('hoursNote', 'Remarque sous les horaires', p.hoursNote)}
      ${A.field('hoursConfirmed', 'Horaires confirmés par le cabinet', p.hoursConfirmed, { type: 'checkbox' })}
    </section>
    <section class="a-card"><h2>Rendez-vous & contact</h2>
      ${A.field('doctolibUrl', 'Lien Doctolib (bouton « Prendre rendez-vous »)', p.doctolibUrl, { type: 'url', required: true, help: 'Collez l’adresse de la page de réservation Doctolib du cabinet.' })}
      <p><a class="a-small-link" href="${p.doctolibUrl}" target="_blank" rel="noopener">Tester le lien actuel ↗</a></p>
      ${A.field('phone', 'Téléphone', p.phone, { required: true })}
      ${A.field('email', 'E-mail', p.email, { type: 'email' })}
    </section>
    <section class="a-card"><h2>Adresse & accès</h2>
      ${A.field('street', 'Rue', p.street, { required: true })}
      <div class="a-two">${A.field('postalCode', 'Code postal', p.postalCode)}${A.field('city', 'Ville', p.city)}</div>
      ${A.field('access', 'Indications d’accès', p.access, { type: 'textarea', rows: 3, help: 'Bâtiment, entrée, stationnement, transports…' })}
      <div class="a-two">${A.field('doorCode', 'Code d’entrée', p.doorCode)}${A.field('showDoorCode', 'Afficher le code sur le site', p.showDoorCode, { type: 'checkbox' })}</div>
      ${A.field('mapsUrl', 'Lien Google Maps', p.mapsUrl, { type: 'url' })}
      <div class="a-two">${A.field('lat', 'Latitude', p.lat)}${A.field('lng', 'Longitude', p.lng)}</div>
    </section>
    <section class="a-card"><h2>Cabinet</h2>
      ${A.field('name', 'Nom du cabinet', p.name, { required: true })}
      ${A.field('practitioners', 'Praticiens', p.practitioners)}
      ${A.field('youtubeUrl', 'Chaîne YouTube', p.youtubeUrl, { type: 'url' })}
      ${A.field('instagramUrl', 'Compte Instagram', p.instagramUrl, { type: 'url' })}
      ${A.field('facebookUrl', 'Page Facebook', p.facebookUrl, { type: 'url', help: 'Laissez un champ vide pour masquer le lien sur le site.' })}
    </section>
    <div class="a-sticky-actions"><button class="a-btn" type="submit">Enregistrer et mettre en ligne</button></div>
  </form>`);
});
router.post('/coordonnees', (req, res) => {
  const p = store.practice();
  const b = req.body;
  const t = (k) => String(b[k] ?? '').trim();
  const url = (k, fallback) => (/^https:\/\//i.test(t(k)) ? t(k) : fallback);
  const next = {
    ...p,
    name: t('name') || p.name, practitioners: t('practitioners'), phone: t('phone') || p.phone, email: t('email'),
    street: t('street') || p.street, postalCode: t('postalCode'), city: t('city'), access: t('access'),
    doorCode: t('doorCode'), showDoorCode: !!b.showDoorCode,
    doctolibUrl: url('doctolibUrl', p.doctolibUrl), mapsUrl: url('mapsUrl', p.mapsUrl), youtubeUrl: url('youtubeUrl', p.youtubeUrl), instagramUrl: t('instagramUrl') ? url('instagramUrl', p.instagramUrl) : '', facebookUrl: t('facebookUrl') ? url('facebookUrl', p.facebookUrl) : '',
    lat: t('lat'), lng: t('lng'),
    hours: p.hours.map((h, i) => ({ day: h.day, text: t(`hour_${i}`) || 'Fermé' })),
    hoursNote: t('hoursNote'), hoursConfirmed: !!b.hoursConfirmed,
  };
  setSetting('practice', next, who(req));
  res.redirect('/admin/coordonnees?ok=settings');
});

// ================================================================ Pages (textes & photos)
router.get('/pages', (req, res) => {
  const pending = {};
  for (const r of db.prepare('SELECT key FROM blocks WHERE draft IS NOT NULL').all()) pending[r.key.split('.')[0]] = true;
  render(req, res, 'Textes & photos', 'pages', html`<h1>Textes & photos</h1>
  <p class="a-lead">Choisissez une page. Vos modifications restent en brouillon jusqu’à ce que vous cliquiez sur « Publier ».</p>
  ${A.pageList(pending)}`);
});

router.get('/pages/:key', (req, res, next) => {
  const page = pages[req.params.key];
  if (!page) return next();
  const blocks = allBlocks();
  const lib = library();
  const key = req.params.key;
  const pending = Object.keys(page.sections).filter((f) => blocks[`${key}.${f}`]?.draft != null);
  const fieldHtml = (f, def) => {
    const b = blocks[`${key}.${f}`];
    const value = b ? (b.draft != null ? b.draft : b.published) : def.default;
    const name = `f_${f}`;
    const label = html`${def.label}${pending.includes(f) ? html` <span class="a-badge a-badge-draft">modifié</span>` : ''}`;
    if (def.type === 'image') return A.imageField(name, label, value, lib);
    if (def.type === 'rows') return A.rowsField(name, label, value, def.columns, def.help, { long: def.long });
    return A.field(name, label, value, { type: def.type === 'text' ? 'text' : def.type, help: def.help, rows: def.type === 'textarea' ? 3 : undefined, counter: def.seo ? (f === 'seo_title' ? 60 : 155) : undefined });
  };
  const content = Object.entries(page.sections).filter(([, d]) => !d.seo);
  const seo = Object.entries(page.sections).filter(([, d]) => d.seo);
  render(req, res, page.title, 'pages', html`
  <p class="a-back"><a href="/admin/pages">← Toutes les pages</a></p>
  <h1>${page.title}</h1>
  <p class="a-lead">${pending.length ? html`${A.statusBadge('pending')} ${pending.length} champ(s) modifié(s), pas encore en ligne.` : 'Tout est publié.'} <a href="${page.path}" target="_blank" rel="noopener">Voir la page en ligne ↗</a></p>
  <form method="post" enctype="multipart/form-data" class="a-form" data-dirty-guard>${A.csrfField(req.csrf)}
    <section class="a-card">${content.map(([f, d]) => fieldHtml(f, d))}</section>
    <details class="a-card a-seo"><summary>Référencement Google (titre et description)</summary>${seo.map(([f, d]) => fieldHtml(f, d))}</details>
    <div class="a-sticky-actions">
      <button class="a-btn a-btn-secondary" name="action" value="save">Enregistrer le brouillon</button>
      <button class="a-btn a-btn-secondary" name="action" value="preview" formtarget="_blank">Aperçu ↗</button>
      <button class="a-btn" name="action" value="publish">Publier</button>
      ${pending.length ? html`<button class="a-btn a-btn-ghost" name="action" value="discard" data-confirm="Annuler toutes les modifications non publiées de cette page ?">Annuler les modifications</button>` : ''}
    </div>
  </form>`, { wide: true });
});

router.post('/pages/:key', async (req, res, next) => {
  const key = req.params.key;
  const page = pages[key];
  if (!page) return next();
  const action = req.body.action || 'save';
  const keys = Object.keys(page.sections).map((f) => `${key}.${f}`);
  if (action === 'discard') { discardBlocks(keys); return res.redirect(`/admin/pages/${key}?ok=discarded`); }
  const blocks = allBlocks();
  const fm = files(req);
  try {
    for (const [f, def] of Object.entries(page.sections)) {
      const bk = `${key}.${f}`;
      const name = `f_${f}`;
      let value;
      if (def.type === 'image') value = await readImage(req, name, fm);
      else if (def.type === 'rows') value = readRows(req, name, def.columns.length);
      else if (def.type === 'rich') value = store.cleanRich(req.body[name]);
      else { if (req.body[name] === undefined) continue; value = String(req.body[name]).trim(); }
      const cur = blocks[bk] ? blocks[bk].published : def.default;
      const prevDraft = blocks[bk]?.draft;
      if (JSON.stringify(value) === JSON.stringify(cur)) { if (prevDraft != null) discardBlocks([bk]); continue; }
      setBlockDraft(bk, value, who(req));
    }
  } catch (e) {
    console.error(e);
    return render(req, res, page.title, 'pages', html`<h1>${page.title}</h1><p><a href="/admin/pages/${key}">Retour</a></p>`, { flash: { type: 'error', text: `Erreur : ${e.message}` }, status: 400 });
  }
  if (action === 'publish') { publishBlocks(keys, who(req)); return res.redirect(`/admin/pages/${key}?ok=published`); }
  if (action === 'preview') return res.redirect(`${page.path}?apercu`);
  res.redirect(`/admin/pages/${key}?ok=saved`);
});

// ================================================================ Blog
const slugify = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'article';
function uniqueSlug(base, exceptId) {
  let s = base; let i = 2;
  while (db.prepare('SELECT id FROM posts WHERE slug = ? AND id != ?').get(s, exceptId || 0)) s = `${base}-${i++}`;
  return s;
}

router.get('/blog', (req, res) => {
  const rows = db.prepare('SELECT * FROM posts ORDER BY COALESCE(published_at, created_at) DESC').all();
  render(req, res, 'Blog', 'blog', html`<div class="a-head-row"><h1>Blog</h1><a class="a-btn" href="/admin/blog/nouveau">+ Nouvel article</a></div>
  <section class="a-card"><ul class="a-list">
    ${rows.length ? rows.map((r) => { const d = J(r.draft) || J(r.published) || {}; return html`<li><a href="/admin/blog/${r.id}"><span>${d.title || '(sans titre)'}</span>${A.statusBadge(r.status)}${r.draft && r.status === 'published' ? A.statusBadge('pending') : ''}</a></li>`; }) : html`<li class="a-empty">Aucun article pour l’instant.</li>`}
  </ul></section>`);
});

function postForm(req, res, row) {
  const d = row ? (J(row.draft) || J(row.published) || {}) : {};
  const lib = library();
  const status = row ? row.status : 'draft';
  render(req, res, row ? 'Modifier l’article' : 'Nouvel article', 'blog', html`
  <p class="a-back"><a href="/admin/blog">← Tous les articles</a></p>
  <h1>${row ? 'Modifier l’article' : 'Nouvel article'} ${row ? A.statusBadge(status) : ''} ${row?.draft && status === 'published' ? A.statusBadge('pending') : ''}</h1>
  ${row && status === 'published' ? html`<p class="a-lead">En ligne : <a href="/blog/${row.slug}" target="_blank" rel="noopener">/blog/${row.slug} ↗</a></p>` : ''}
  <form method="post" action="${row ? `/admin/blog/${row.id}` : '/admin/blog'}" enctype="multipart/form-data" class="a-form" data-dirty-guard>${A.csrfField(req.csrf)}
    <section class="a-card">
      ${A.field('title', 'Titre', d.title, { required: true })}
      ${A.field('excerpt', 'Résumé (affiché dans la liste des articles)', d.excerpt, { type: 'textarea', rows: 2, maxlength: 300 })}
      ${A.imageField('cover', 'Image de couverture', d.cover, lib, { removable: true })}
      ${A.field('body', 'Texte de l’article', d.body, { type: 'rich', help: 'Utilisez le bouton « Titre » pour les intertitres. Pas de données de patients sans accord écrit.' })}
    </section>
    <details class="a-card a-seo"><summary>Référencement Google et adresse de la page</summary>
      ${A.field('slug', 'Adresse de la page (/blog/…)', row ? row.slug : '', { help: 'Laissez vide pour la créer à partir du titre. Si vous la modifiez, l’ancienne adresse sera redirigée.' })}
      ${A.field('seo_title', 'Titre pour Google', d.seo_title, { counter: 60 })}
      ${A.field('seo_description', 'Description pour Google', d.seo_description, { type: 'textarea', rows: 2, counter: 155 })}
    </details>
    <div class="a-sticky-actions">
      <button class="a-btn a-btn-secondary" name="action" value="save">Enregistrer le brouillon</button>
      <button class="a-btn a-btn-secondary" name="action" value="preview" formtarget="_blank">Aperçu ↗</button>
      <button class="a-btn" name="action" value="publish">Publier</button>
      ${row && status === 'published' ? html`<button class="a-btn a-btn-ghost" name="action" value="unpublish" data-confirm="Retirer cet article du site ?">Retirer du site</button>` : ''}
      ${row?.draft && row.published ? html`<button class="a-btn a-btn-ghost" name="action" value="discard">Annuler les modifications</button>` : ''}
      ${row ? html`<button class="a-btn a-btn-danger" name="action" value="delete" data-confirm="Supprimer définitivement cet article ?">Supprimer</button>` : ''}
    </div>
  </form>`, { wide: true });
}
router.get('/blog/nouveau', (req, res) => postForm(req, res, null));
router.get('/blog/:id', (req, res, next) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.id));
  if (!row) return next();
  postForm(req, res, row);
});

async function savePost(req, res, row) {
  const action = req.body.action || 'save';
  if (row && action === 'delete') {
    db.prepare('DELETE FROM posts WHERE id = ?').run(row.id);
    logHistory('post', row.id, 'delete', J(row.published), who(req));
    return res.redirect('/admin/blog?ok=deleted');
  }
  if (row && action === 'unpublish') {
    db.prepare("UPDATE posts SET status = 'unpublished', updated_at = ?, updated_by = ? WHERE id = ?").run(now(), who(req), row.id);
    return res.redirect(`/admin/blog/${row.id}?ok=unpublished`);
  }
  if (row && action === 'discard') { db.prepare('UPDATE posts SET draft = NULL WHERE id = ?').run(row.id); return res.redirect(`/admin/blog/${row.id}?ok=discarded`); }
  const title = String(req.body.title || '').trim() || 'Sans titre';
  const data = {
    title,
    excerpt: String(req.body.excerpt || '').trim(),
    body: store.cleanRich(req.body.body),
    cover: await readImage(req, 'cover', files(req)),
    seo_title: String(req.body.seo_title || '').trim(),
    seo_description: String(req.body.seo_description || '').trim(),
  };
  const wanted = uniqueSlug(slugify(req.body.slug || (row ? row.slug : title)), row?.id);
  let id = row?.id;
  if (!row) {
    id = db.prepare("INSERT INTO posts (slug, status, draft, updated_at, updated_by) VALUES (?, 'draft', ?, ?, ?)").run(wanted, S(data), now(), who(req)).lastInsertRowid;
  } else {
    if (wanted !== row.slug) {
      if (row.status === 'published') db.prepare('INSERT OR REPLACE INTO redirects (from_path, to_path, note) VALUES (?,?,?)').run(`/blog/${row.slug}`, `/blog/${wanted}`, 'Article renommé');
      db.prepare('UPDATE posts SET slug = ? WHERE id = ?').run(wanted, row.id);
    }
    db.prepare('UPDATE posts SET draft = ?, updated_at = ?, updated_by = ? WHERE id = ?').run(S(data), now(), who(req), row.id);
  }
  if (action === 'publish') {
    db.prepare("UPDATE posts SET published = draft, draft = NULL, status = 'published', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?").run(now(), now(), id);
    logHistory('post', id, 'publish', data, who(req));
    return res.redirect(`/admin/blog/${id}?ok=published`);
  }
  if (action === 'preview') return res.redirect(`/blog/${wanted}?apercu`);
  res.redirect(`/admin/blog/${id}?ok=saved`);
}
router.post('/blog', (req, res) => savePost(req, res, null));
router.post('/blog/:id', (req, res, next) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.id));
  if (!row) return next();
  savePost(req, res, row);
});

// ================================================================ Pages par ville (référencement local)
const VILLE_ROWS = {
  access: ['Accès depuis la ville', ['Moyen', 'Détail'], [1], 'Voiture, train, bus, à pied… Vérifiez lignes et arrêts avant de publier.'],
  why: ['Pourquoi nous choisir', ['Titre', 'Texte'], [1], 'Arguments vérifiables uniquement.'],
  faq: ['Questions fréquentes de la ville', ['Question', 'Réponse'], [1], 'Affichées sur la page et transmises à Google (données structurées FAQ). {{telephone}} est remplacé automatiquement.'],
  quiz: ['Quiz « Ai-je besoin d’un orthodontiste ? »', ['Question (réponse Oui / Non / Je ne sais pas)'], [0], 'Une réponse « Oui » affiche le conseil de prendre un bilan. Rien n’est enregistré.'],
  sources: ['Liens utiles (sources externes)', ['Libellé', 'Adresse (https://…) ou {{doctolib}}'], [], ''],
};
const DOC_OPTIONS = [['wanono', 'Dr Jérôme Wanono'], ['telegat', 'Dr Narcisa Telegat']];
function uniqueVilleSlug(base, exceptId) {
  let s = base; let i = 2;
  while (db.prepare('SELECT id FROM villes WHERE slug = ? AND id != ?').get(s, exceptId || 0)) s = `${base}-${i++}`;
  return s;
}
router.get('/villes', (req, res) => {
  const rows = db.prepare('SELECT * FROM villes ORDER BY sort, id').all();
  render(req, res, 'Pages par ville', 'villes', html`<div class="a-head-row"><h1>Pages par ville</h1><a class="a-btn" href="/admin/villes/nouvelle">+ Nouvelle ville</a></div>
  <p class="a-lead">Pages « Orthodontiste à … » pour le référencement local. Chaque page doit rester <strong>unique</strong> (sujet principal, FAQ et accès propres à la ville) : Google pénalise les pages copiées-collées. Vérifiez les « points à vérifier » avant de publier.</p>
  <section class="a-card"><ul class="a-list">
    ${rows.length ? rows.map((r) => { const d = J(r.draft) || J(r.published) || {}; return html`<li><a href="/admin/villes/${r.id}"><span>${d.city || r.slug}</span>${A.statusBadge(r.status)}${r.draft && r.status === 'published' ? A.statusBadge('pending') : ''}</a></li>`; }) : html`<li class="a-empty">Aucune page pour l’instant.</li>`}
  </ul></section>`);
});
function villeForm(req, res, row) {
  const d = row ? (J(row.draft) || J(row.published) || {}) : { why: require('../villes').WHY, quiz: require('../villes').QUIZ };
  const status = row ? row.status : 'draft';
  const lib = library();
  const rowsF = (k) => { const [label, cols, long, help] = VILLE_ROWS[k]; return A.rowsField(k, label, d[k], cols, help, { long }); };
  render(req, res, row ? `Page ${d.city || ''}` : 'Nouvelle page ville', 'villes', html`
  <p class="a-back"><a href="/admin/villes">← Toutes les villes</a></p>
  <h1>${row ? `Orthodontiste à ${d.city || '…'}` : 'Nouvelle page ville'} ${row ? A.statusBadge(status) : ''} ${row?.draft && status === 'published' ? A.statusBadge('pending') : ''}</h1>
  ${row && status === 'published' ? html`<p class="a-lead">En ligne : <a href="/${row.slug}" target="_blank" rel="noopener">/${row.slug} ↗</a></p>` : ''}
  <form method="post" action="${row ? `/admin/villes/${row.id}` : '/admin/villes'}" enctype="multipart/form-data" class="a-form" data-dirty-guard>${A.csrfField(req.csrf)}
    ${d.verify ? html`<section class="a-card a-warn"><h2>Points à vérifier avant publication</h2><ul>${String(d.verify).split('\n').filter(Boolean).map((l) => html`<li>${l}</li>`)}</ul></section>` : ''}
    <section class="a-card">
      ${A.field('city', 'Ville', d.city, { required: true })}
      ${A.field('title', 'Titre de la page', d.title, { help: 'Mettez un mot entre *astérisques* pour l’afficher en italique doré. Ex. : Orthodontiste à *Enghien-les-Bains*' })}
      ${A.field('tldr', 'L’essentiel en 30 secondes (une idée par ligne)', d.tldr, { type: 'textarea', rows: 4 })}
      ${A.field('intro', 'Introduction', d.intro, { type: 'rich' })}
      ${A.imageField('photo', 'Photo (façade, entrée, salle…)', d.photo, lib, { removable: true })}
    </section>
    <section class="a-card">${rowsF('access')}</section>
    <section class="a-card">
      ${A.field('focus_title', 'Sujet principal de la page (titre)', d.focus_title, { help: 'Choisissez un angle différent pour chaque ville (enfants, adultes, ados, contention…).' })}
      ${A.field('focus_text', 'Sujet principal (texte)', d.focus_text, { type: 'rich' })}
    </section>
    <section class="a-card">${rowsF('why')}</section>
    <section class="a-card">${rowsF('faq')}</section>
    <section class="a-card">${rowsF('quiz')}</section>
    <section class="a-card">
      <h2>Auteur et avis du praticien</h2>
      ${A.field('author', 'Page signée par', d.author || 'wanono', { type: 'select', options: DOC_OPTIONS, help: 'La carte « Page rédigée par » affiche la photo, le titre et les repères saisis dans Textes & photos › Le cabinet.' })}
      ${A.field('doctolib_profile', 'Lien du profil Doctolib du praticien', d.doctolib_profile, { type: 'url', placeholder: 'https://www.doctolib.fr/orthodontiste/montmorency/…' })}
      ${A.field('pov_author', 'Encadré « Mon point de vue » : praticien', d.pov_author || d.author || 'wanono', { type: 'select', options: DOC_OPTIONS })}
      ${A.field('pov_text', 'Encadré « Mon point de vue » : texte', d.pov_text, { type: 'textarea', rows: 4, help: 'Quelques phrases du praticien, avec ses mots : une observation de terrain, un conseil concret pour les patients de cette ville. L’encadré n’apparaît que s’il est rempli.' })}
    </section>
    <section class="a-card">${rowsF('sources')}</section>
    <details class="a-card a-seo" open><summary>Référencement Google et adresse de la page</summary>
      ${A.field('slug', 'Adresse de la page', row ? row.slug : '', { help: 'Doit commencer par « orthodontiste- ». Laissez vide pour la créer à partir de la ville. Si vous la modifiez, l’ancienne adresse sera redirigée.' })}
      ${A.field('seo_title', 'Titre pour Google', d.seo_title, { counter: 60 })}
      ${A.field('seo_description', 'Description pour Google', d.seo_description, { type: 'textarea', rows: 2, counter: 155 })}
      ${A.field('sort', 'Ordre dans le pied de page', row ? row.sort : 10, { type: 'number' })}
      ${A.field('verify', 'Points à vérifier (interne, jamais affiché sur le site)', d.verify, { type: 'textarea', rows: 4, help: 'Une ligne par point. Videz ce champ quand tout est vérifié.' })}
    </details>
    <div class="a-sticky-actions">
      <button class="a-btn a-btn-secondary" name="action" value="save">Enregistrer le brouillon</button>
      <button class="a-btn a-btn-secondary" name="action" value="preview" formtarget="_blank">Aperçu ↗</button>
      <button class="a-btn" name="action" value="publish">Publier</button>
      ${row && status === 'published' ? html`<button class="a-btn a-btn-ghost" name="action" value="unpublish" data-confirm="Retirer cette page du site ?">Retirer du site</button>` : ''}
      ${row?.draft && row.published ? html`<button class="a-btn a-btn-ghost" name="action" value="discard">Annuler les modifications</button>` : ''}
      ${row ? html`<button class="a-btn a-btn-danger" name="action" value="delete" data-confirm="Supprimer définitivement cette page ?">Supprimer</button>` : ''}
    </div>
  </form>`, { wide: true });
}
router.get('/villes/nouvelle', (req, res) => villeForm(req, res, null));
router.get('/villes/:id', (req, res, next) => {
  const row = db.prepare('SELECT * FROM villes WHERE id = ?').get(Number(req.params.id));
  if (!row) return next();
  villeForm(req, res, row);
});
async function saveVille(req, res, row) {
  const action = req.body.action || 'save';
  if (row && action === 'delete') {
    db.prepare('DELETE FROM villes WHERE id = ?').run(row.id);
    logHistory('ville', row.id, 'delete', J(row.published), who(req));
    return res.redirect('/admin/villes?ok=deleted');
  }
  if (row && action === 'unpublish') {
    db.prepare("UPDATE villes SET status = 'unpublished', updated_at = ?, updated_by = ? WHERE id = ?").run(now(), who(req), row.id);
    return res.redirect(`/admin/villes/${row.id}?ok=unpublished`);
  }
  if (row && action === 'discard') { db.prepare('UPDATE villes SET draft = NULL WHERE id = ?').run(row.id); return res.redirect(`/admin/villes/${row.id}?ok=discarded`); }
  const txt = (k) => String(req.body[k] || '').trim();
  const doc = (k) => (['wanono', 'telegat'].includes(req.body[k]) ? req.body[k] : 'wanono');
  const city = txt('city') || 'Ville';
  const profile = txt('doctolib_profile');
  const data = {
    city,
    title: txt('title') || `Orthodontiste à *${city}*`,
    tldr: txt('tldr'),
    intro: store.cleanRich(req.body.intro),
    photo: await readImage(req, 'photo', files(req)),
    focus_title: txt('focus_title'),
    focus_text: store.cleanRich(req.body.focus_text),
    author: doc('author'),
    pov_author: doc('pov_author'),
    pov_text: txt('pov_text'),
    doctolib_profile: /^https:\/\//.test(profile) ? profile : '',
    seo_title: txt('seo_title'),
    seo_description: txt('seo_description'),
    verify: txt('verify'),
  };
  for (const [k, [, cols]] of Object.entries(VILLE_ROWS)) data[k] = readRows(req, k, cols.length);
  const base = slugify(req.body.slug || (row ? row.slug : `orthodontiste-${city}`));
  const wanted = uniqueVilleSlug(base.startsWith('orthodontiste-') ? base : `orthodontiste-${base}`, row?.id);
  const sort = Number.isFinite(Number(req.body.sort)) ? Math.round(Number(req.body.sort)) : 10;
  let id = row?.id;
  if (!row) {
    id = db.prepare("INSERT INTO villes (slug, status, draft, sort, updated_at, updated_by) VALUES (?, 'draft', ?, ?, ?, ?)").run(wanted, S(data), sort, now(), who(req)).lastInsertRowid;
  } else {
    if (wanted !== row.slug) {
      if (row.status === 'published') db.prepare('INSERT OR REPLACE INTO redirects (from_path, to_path, note) VALUES (?,?,?)').run(`/${row.slug}`, `/${wanted}`, 'Page ville renommée');
      db.prepare('UPDATE villes SET slug = ? WHERE id = ?').run(wanted, row.id);
    }
    db.prepare('UPDATE villes SET draft = ?, sort = ?, updated_at = ?, updated_by = ? WHERE id = ?').run(S(data), sort, now(), who(req), row.id);
  }
  if (action === 'publish') {
    db.prepare("UPDATE villes SET published = draft, draft = NULL, status = 'published', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?").run(now(), now(), id);
    logHistory('ville', id, 'publish', data, who(req));
    return res.redirect(`/admin/villes/${id}?ok=published`);
  }
  if (action === 'preview') return res.redirect(`/${wanted}?apercu`);
  res.redirect(`/admin/villes/${id}?ok=saved`);
}
router.post('/villes', (req, res) => saveVille(req, res, null));
router.post('/villes/:id', (req, res, next) => {
  const row = db.prepare('SELECT * FROM villes WHERE id = ?').get(Number(req.params.id));
  if (!row) return next();
  saveVille(req, res, row);
});

// ================================================================ FAQ
const linkOptions = () => [['', 'Automatique'], ...Object.keys(chat.PAGE_HINTS).concat(['faq']).map((k) => [k, pages[k].title])];
router.get('/faq', (req, res) => {
  const list = store.faqList({ preview: true, includeInactive: true });
  const all = db.prepare('SELECT * FROM faq ORDER BY sort, id').all();
  const cats = [...new Set(all.map((f) => f.category))];
  render(req, res, 'FAQ & bulle Q', 'faq', html`
  <div class="a-head-row"><h1>FAQ & bulle Q</h1><a class="a-btn" href="/admin/faq/nouvelle">+ Nouvelle question</a></div>
  <p class="a-lead">La bulle Q répond uniquement à partir de ces réponses publiées et des coordonnées du cabinet. Une réponse corrigée et publiée est utilisée immédiatement. Cochez « réponse officielle » pour qu’elle soit citée mot pour mot.</p>
  <div class="a-cols">
    <div>
      ${cats.map((cat) => html`<section class="a-card"><h2>${cat}</h2><ul class="a-list">
        ${all.filter((f) => f.category === cat).map((r) => { const d = J(r.draft) || J(r.published) || {}; return html`<li><a href="/admin/faq/${r.id}"><span>${d.question || '(sans question)'}</span>
          ${!r.published ? A.statusBadge('draft') : ''}${r.draft && r.published ? A.statusBadge('pending') : ''}${!r.active ? A.statusBadge('inactive') : ''}${r.verbatim ? A.statusBadge('official') : ''}${r.public === 0 ? A.statusBadge('internal') : ''}</a></li>`; })}
      </ul></section>`)}
    </div>
    <div>${A.chatTester(req.csrf)}</div>
  </div>
  <p class="a-help">${list.filter((f) => f.active).length} question(s) actives.</p>`, { wide: true });
});

function faqForm(req, res, row) {
  const d = row ? (J(row.draft) || J(row.published) || {}) : {};
  const cats = [...new Set(db.prepare('SELECT category FROM faq').all().map((r) => r.category))];
  render(req, res, row ? 'Modifier une question' : 'Nouvelle question', 'faq', html`
  <p class="a-back"><a href="/admin/faq">← Toutes les questions</a></p>
  <h1>${row ? 'Modifier une question' : 'Nouvelle question'}</h1>
  ${row ? html`<p class="a-lead">${row.published ? A.statusBadge('published') : A.statusBadge('draft')} ${row.draft && row.published ? A.statusBadge('pending') : ''} ${!row.active ? A.statusBadge('inactive') : ''}</p>` : ''}
  ${row?.draft && row.published ? html`<details class="a-card"><summary>Voir la réponse actuellement en ligne</summary><p><strong>${J(row.published).question}</strong></p><p class="a-pre">${J(row.published).answer}</p></details>` : ''}
  <div class="a-cols">
    <form method="post" action="${row ? `/admin/faq/${row.id}` : '/admin/faq'}" class="a-form" data-dirty-guard>${A.csrfField(req.csrf)}
      <section class="a-card">
        ${A.field('question', 'Question', d.question, { required: true })}
        ${A.field('answer', 'Réponse', d.answer, { type: 'textarea', rows: 7, required: true, help: 'Texte simple. Vous pouvez insérer {{telephone}}, {{adresse}}, {{acces}}, {{horaires}}, {{doctolib}} ou {{email}} : ils seront remplacés automatiquement par les coordonnées à jour.' })}
        ${A.field('verbatim', 'Réponse officielle : la bulle la cite mot pour mot, sans reformulation', row ? row.verbatim : 0, { type: 'checkbox' })}
        ${A.field('public', 'Afficher aussi sur la page « Questions fréquentes » du site', row ? row.public !== 0 : 1, { type: 'checkbox', help: 'Décoché : seule la bulle Q connaît cette réponse.' })}
        ${A.field('link', 'Page proposée sous la réponse de Q', row ? row.link || '' : '', { type: 'select', options: linkOptions(), help: 'Un bouton « Voir : … » mène à cette page. « Automatique » : Q choisit selon la question.' })}
        <div class="a-two">${A.field('category', 'Thème', row ? row.category : 'Général', { list: 'cats' })}${A.field('sort', 'Ordre d’affichage', row ? row.sort : 100, { type: 'number' })}</div>
        <datalist id="cats">${cats.map((c) => html`<option value="${c}">`)}</datalist>
      </section>
      <div class="a-sticky-actions">
        <button class="a-btn a-btn-secondary" name="action" value="save">Enregistrer le brouillon</button>
        <button class="a-btn" name="action" value="publish">Publier</button>
        ${row?.draft && row.published ? html`<button class="a-btn a-btn-ghost" name="action" value="discard">Annuler les modifications</button>` : ''}
        ${row ? html`<button class="a-btn a-btn-ghost" name="action" value="toggle">${row.active ? 'Désactiver' : 'Réactiver'}</button>` : ''}
        ${row ? html`<button class="a-btn a-btn-danger" name="action" value="delete" data-confirm="Supprimer définitivement cette question ?">Supprimer</button>` : ''}
      </div>
    </form>
    <div>${A.chatTester(req.csrf, { title: 'Tester avec ce brouillon' })}</div>
  </div>`, { wide: true });
}
router.get('/faq/nouvelle', (req, res) => faqForm(req, res, null));
router.get('/faq/:id', (req, res, next) => {
  const row = db.prepare('SELECT * FROM faq WHERE id = ?').get(Number(req.params.id));
  if (!row) return next();
  faqForm(req, res, row);
});
function saveFaq(req, res, row) {
  const action = req.body.action || 'save';
  if (row && action === 'delete') { db.prepare('DELETE FROM faq WHERE id = ?').run(row.id); logHistory('faq', row.id, 'delete', J(row.published), who(req)); return res.redirect('/admin/faq?ok=deleted'); }
  if (row && action === 'toggle') { db.prepare('UPDATE faq SET active = 1 - active, updated_at = ?, updated_by = ? WHERE id = ?').run(now(), who(req), row.id); return res.redirect(`/admin/faq/${row.id}?ok=toggled`); }
  if (row && action === 'discard') { db.prepare('UPDATE faq SET draft = NULL WHERE id = ?').run(row.id); return res.redirect(`/admin/faq/${row.id}?ok=discarded`); }
  const data = { question: String(req.body.question || '').trim(), answer: String(req.body.answer || '').trim() };
  const meta = [String(req.body.category || 'Général').trim() || 'Général', Number(req.body.sort) || 100, req.body.verbatim ? 1 : 0, req.body.public ? 1 : 0, pages[req.body.link] ? req.body.link : null];
  let id = row?.id;
  if (!row) id = db.prepare('INSERT INTO faq (category, sort, verbatim, public, link, draft, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?)').run(...meta, S(data), now(), who(req)).lastInsertRowid;
  else db.prepare('UPDATE faq SET category = ?, sort = ?, verbatim = ?, public = ?, link = ?, draft = ?, updated_at = ?, updated_by = ? WHERE id = ?').run(...meta, S(data), now(), who(req), row.id);
  if (action === 'publish') {
    db.prepare('UPDATE faq SET published = draft, draft = NULL WHERE id = ?').run(id);
    logHistory('faq', id, 'publish', data, who(req));
    return res.redirect(`/admin/faq/${id}?ok=published`);
  }
  res.redirect(`/admin/faq/${id}?ok=saved`);
}
router.post('/faq', (req, res) => saveFaq(req, res, null));
router.post('/faq/:id', (req, res, next) => {
  const row = db.prepare('SELECT * FROM faq WHERE id = ?').get(Number(req.params.id));
  if (!row) return next();
  saveFaq(req, res, row);
});

router.post('/api/chat-test', express.json({ limit: '8kb' }), async (req, res) => {
  try {
    const out = await chat.answer(req.body?.message, req.body?.history, { preview: !!req.body?.preview, admin: true, ip: req.ip });
    res.json(out);
  } catch (e) { res.json({ fallback: true, reason: 'unavailable' }); }
});

// ================================================================ Conversations de Q (apprentissage)
const SOURCE_LABEL = { faq: ['Réponse officielle', 'gold'], ai: ['Rédigée par Q', 'ok'], 'fallback:unconfigured': ['Sans réponse (clé absente)', 'off'], 'fallback:quota': ['Sans réponse (limite atteinte)', 'off'], 'fallback:ip': ['Sans réponse (trop de questions)', 'off'], 'fallback:unavailable': ['Sans réponse (service indisponible)', 'off'] };
const STATUS_LABEL = { new: ['À relire', 'draft'], reviewed: ['Validée', 'ok'], corrected: ['Corrigée', 'gold'], ignored: ['Ignorée', 'off'] };
const badge = (map, k) => { const [l, c] = map[k] || [k, '']; return html`<span class="a-badge a-badge-${c}">${l}</span>`; };
const dt = (s) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris' }).format(new Date(`${s}Z`));

router.get('/conversations', (req, res) => {
  const filtre = ['new', 'all', 'corrected'].includes(req.query.filtre) ? req.query.filtre : 'new';
  const where = filtre === 'all' ? '' : `WHERE status = '${filtre}'`;
  const rows = db.prepare(`SELECT * FROM chat_log ${where} ORDER BY id DESC LIMIT 200`).all();
  const counts = Object.fromEntries(db.prepare('SELECT status, COUNT(*) n FROM chat_log GROUP BY status').all().map((r) => [r.status, r.n]));
  render(req, res, 'Conversations de Q', 'conversations', html`
  <h1>Conversations de Q</h1>
  <p class="a-lead">Les questions posées à la bulle (sans données personnelles, conservées ${chat.LOG_DAYS} jours). Si une réponse ne convient pas, cliquez sur « Corriger » : votre réponse sera utilisée pour les prochaines questions semblables.</p>
  <nav class="a-tabs" aria-label="Filtre">
    <a href="?filtre=new"${filtre === 'new' ? raw(' aria-current="page"') : ''}>À relire (${counts.new || 0})</a>
    <a href="?filtre=corrected"${filtre === 'corrected' ? raw(' aria-current="page"') : ''}>Corrigées (${counts.corrected || 0})</a>
    <a href="?filtre=all"${filtre === 'all' ? raw(' aria-current="page"') : ''}>Toutes</a>
  </nav>
  ${rows.length ? html`<div class="a-convs">${rows.map((r) => html`<article class="a-card a-conv">
    <header><span class="a-dim">${dt(r.created_at)}</span> ${badge(SOURCE_LABEL, r.source)} ${badge(STATUS_LABEL, r.status)}${r.context ? html` <span class="a-badge">Suite de conversation</span>` : ''}</header>
    <p class="a-conv-q">${r.question}</p>
    <p class="a-pre a-conv-a">${r.answer || '— Q n’a pas pu répondre : le visiteur a vu la FAQ et les coordonnées.'}</p>
    <div class="a-row-actions">
      <a class="a-btn a-btn-small" href="/admin/conversations/${r.id}">Corriger</a>
      ${r.status === 'new' ? html`<form method="post" action="/admin/conversations/${r.id}">${A.csrfField(req.csrf)}<button class="a-btn a-btn-secondary a-btn-small" name="action" value="ok">Réponse correcte</button> <button class="a-btn a-btn-ghost a-btn-small" name="action" value="ignore">Ignorer</button></form>` : ''}
    </div>
  </article>`)}</div>` : html`<section class="a-card"><p class="a-empty">Rien à relire pour le moment.</p></section>`}`, { wide: true });
});

router.get('/conversations/:id', (req, res, next) => {
  const r = db.prepare('SELECT * FROM chat_log WHERE id = ?').get(Number(req.params.id));
  if (!r) return next();
  const linked = r.faq_id ? db.prepare('SELECT * FROM faq WHERE id = ?').get(r.faq_id) : null;
  const cats = [...new Set(db.prepare('SELECT category FROM faq').all().map((x) => x.category))];
  render(req, res, 'Corriger une réponse', 'conversations', html`
  <p class="a-back"><a href="/admin/conversations">← Conversations</a></p>
  <h1>Corriger une réponse</h1>
  <div class="a-cols">
    <div>
      <section class="a-card">
        <p class="a-dim">${dt(r.created_at)} · ${badge(SOURCE_LABEL, r.source)}</p>
        ${r.context ? html`<details class="a-context" open><summary>Début de la conversation</summary>${(J(r.context) || []).map((m) => html`<p class="a-ctx a-ctx-${m.role}"><strong>${m.role === 'user' ? 'Visiteur' : 'Q'} :</strong> ${m.content}</p>`)}</details>` : ''}
        <h2>Question du visiteur</h2><p class="a-conv-q">${r.question}</p>
        <h2>Réponse donnée par Q</h2><p class="a-pre">${r.answer || '— (aucune réponse)'}</p>
        ${linked ? html`<p class="a-flash a-flash-warn">Cette réponse vient de la question officielle « ${(J(linked.published) || {}).question} ». Pour la changer partout, <a href="/admin/faq/${linked.id}">modifiez cette question</a>.</p>` : ''}
      </section>
      <form method="post" action="/admin/conversations/${r.id}" class="a-form">${A.csrfField(req.csrf)}
        <section class="a-card">
          <h2>Ce que Q doit répondre à l’avenir</h2>
          ${A.field('question', 'Question (vous pouvez la reformuler de façon générale)', r.question, { required: true })}
          ${A.field('answer', 'Bonne réponse', r.answer || '', { type: 'textarea', rows: 6, required: true, help: 'Vous pouvez utiliser {{telephone}}, {{adresse}}, {{horaires}}, {{doctolib}}.' })}
          ${A.field('verbatim', 'Réponse officielle : Q la cite mot pour mot', 1, { type: 'checkbox' })}
          ${A.field('public', 'Afficher aussi sur la page « Questions fréquentes » du site', 0, { type: 'checkbox' })}
          ${A.field('link', 'Page proposée sous la réponse', '', { type: 'select', options: linkOptions() })}
          ${A.field('category', 'Thème', 'Ajoutées depuis la bulle', { list: 'cats' })}
          <datalist id="cats">${cats.map((c) => html`<option value="${c}">`)}</datalist>
        </section>
        <div class="a-sticky-actions">
          <button class="a-btn" name="action" value="correct">Enregistrer : Q répondra ainsi</button>
          <button class="a-btn a-btn-secondary" name="action" value="ok">La réponse était correcte</button>
          <button class="a-btn a-btn-ghost" name="action" value="ignore">Ignorer</button>
          <button class="a-btn a-btn-danger" name="action" value="delete" data-confirm="Supprimer cette conversation du journal ?">Supprimer</button>
        </div>
      </form>
    </div>
    <div>${A.chatTester(req.csrf, { title: 'Vérifier la nouvelle réponse', preview: false })}</div>
  </div>`, { wide: true });
});

router.post('/conversations/:id', (req, res, next) => {
  const r = db.prepare('SELECT * FROM chat_log WHERE id = ?').get(Number(req.params.id));
  if (!r) return next();
  const action = req.body.action;
  if (action === 'delete') { db.prepare('DELETE FROM chat_log WHERE id = ?').run(r.id); return res.redirect('/admin/conversations?ok=deleted'); }
  if (action === 'ok' || action === 'ignore') {
    db.prepare('UPDATE chat_log SET status = ? WHERE id = ?').run(action === 'ok' ? 'reviewed' : 'ignored', r.id);
    return res.redirect('/admin/conversations?ok=toggled');
  }
  const data = { question: String(req.body.question || r.question).trim(), answer: String(req.body.answer || '').trim() };
  if (!data.answer) return res.redirect(`/admin/conversations/${r.id}`);
  const id = db.prepare('INSERT INTO faq (category, sort, verbatim, public, link, published, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(String(req.body.category || 'Ajoutées depuis la bulle').trim() || 'Ajoutées depuis la bulle', 900, req.body.verbatim ? 1 : 0, req.body.public ? 1 : 0, pages[req.body.link] ? req.body.link : null, S(data), now(), who(req)).lastInsertRowid;
  logHistory('faq', id, 'publish', data, who(req));
  db.prepare("UPDATE chat_log SET status = 'corrected', corrected_faq_id = ? WHERE id = ?").run(id, r.id);
  res.redirect(`/admin/conversations/${r.id}?ok=learned`);
});

// ================================================================ Réglages de Q
router.get('/assistant', (req, res) => {
  const st = chat.assistantSettings();
  render(req, res, 'Réglages de Q', 'assistant', html`
  <h1>Réglages de Q</h1>
  <div class="a-cols">
    <form method="post" class="a-form">${A.csrfField(req.csrf)}
      <section class="a-card">
        <h2>Informations pratiques pour Q</h2>
        <p class="a-help">Ces informations ne sont pas affichées sur le site : seule la bulle Q les connaît. Écrivez simplement, une information par ligne.</p>
        ${A.field('notes', 'Informations validées par le cabinet', st.notes, { type: 'textarea', rows: 12, help: 'Exemples : « Paiement : carte bancaire, chèque et espèces. » « Parking gratuit dans la rue des Sablons. » « Tiers payant : oui avec la plupart des mutuelles. » « En cas d’appareil cassé hors horaires : laisser un message, rappel le jour ouvré suivant. »' })}
      </section>
      <section class="a-card">
        <h2>Questions générales d’orthodontie</h2>
        ${A.field('allowGeneral', 'Autoriser Q à expliquer des notions générales d’orthodontie (ex. « Qu’est-ce qu’une béance ? »)', st.allowGeneral, { type: 'checkbox', help: 'Q reste prudent, ne donne jamais d’avis sur un cas personnel et rappelle que seul un examen au cabinet permet de conclure. Les tarifs, horaires et services restent limités aux informations du cabinet.' })}
      </section>
      <div class="a-sticky-actions"><button class="a-btn" type="submit">Enregistrer</button></div>
    </form>
    <div>${A.chatTester(req.csrf, { title: 'Tester Q', preview: false })}
      ${(() => { const d = chat.diagnostic(); const t = (x) => (x ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'Europe/Paris' }).format(new Date(x)) : '—'); return html`<section class="a-card"><h2>Diagnostic Groq</h2><ul class="a-plain">
        <li>Clé Groq : <strong>${d.hasKey ? 'configurée' : 'absente'}</strong></li>
        <li>Modèle principal : ${d.model} · secours : ${d.fallbackModel}</li>
        <li>Dernière réponse réussie : ${t(d.lastOk)}${d.lastModel ? ` (modèle ${d.lastModel})` : ''}</li>
        <li>Taille du dernier envoi : ${d.lastPromptTokens ? `≈ ${d.lastPromptTokens} jetons` : '—'}</li>
        <li>Dernière erreur : ${d.lastError ? `${t(d.lastError.at)} — ${d.lastError.message}` : 'aucune depuis le dernier démarrage'}</li>
      </ul><p class="a-help">Erreur 429 : quota Groq dépassé (requêtes ou jetons par minute ou par jour). Le compte gratuit est limité ; le forfait « Developer » de Groq, payé à l’usage, relève fortement ces limites.</p></section>`; })()}
    </div>
  </div>`, { wide: true });
});
router.post('/assistant', (req, res) => {
  setSetting('assistant', { notes: String(req.body.notes || '').trim().slice(0, 6000), allowGeneral: !!req.body.allowGeneral }, who(req));
  res.redirect('/admin/assistant?ok=published');
});

// ================================================================ Avant / après
router.get('/avant-apres', (req, res) => {
  const rows = db.prepare('SELECT * FROM cases ORDER BY sort, id').all();
  render(req, res, 'Avant / après', 'cases', html`<div class="a-head-row"><h1>Avant / après</h1><a class="a-btn" href="/admin/avant-apres/nouveau">+ Nouveau cas</a></div>
  <p class="a-lead">Ne publiez que des visuels validés, avec l’accord écrit du patient. Préférez des photos où le visage n’est pas reconnaissable.</p>
  <section class="a-card"><ul class="a-list a-cases">${rows.map((r) => { const d = J(r.draft) || J(r.published) || {}; const b = media.getMedia(d.before); const a = media.getMedia(d.after); return html`<li><a href="/admin/avant-apres/${r.id}">
    <span class="a-case-thumbs">${b ? html`<img src="/media/${b.slug}-${b.widths[0]}.jpg" alt="">` : ''}${a ? html`<img src="/media/${a.slug}-${a.widths[0]}.jpg" alt="">` : ''}</span>
    <span>${d.title || '(sans titre)'}</span>${!r.published ? A.statusBadge('draft') : ''}${r.draft && r.published ? A.statusBadge('pending') : ''}${!r.active ? A.statusBadge('inactive') : ''}</a></li>`; })}</ul></section>`);
});
function caseForm(req, res, row) {
  const d = row ? (J(row.draft) || J(row.published) || {}) : {};
  const lib = library();
  render(req, res, 'Cas avant / après', 'cases', html`<p class="a-back"><a href="/admin/avant-apres">← Tous les cas</a></p>
  <h1>${row ? 'Modifier le cas' : 'Nouveau cas'}</h1>
  <form method="post" action="${row ? `/admin/avant-apres/${row.id}` : '/admin/avant-apres'}" enctype="multipart/form-data" class="a-form" data-dirty-guard>${A.csrfField(req.csrf)}
    <section class="a-card">
      ${A.field('title', 'Titre', d.title, { required: true })}
      ${A.field('text', 'Description courte', d.text, { type: 'textarea', rows: 2 })}
      ${A.imageField('before', 'Photo avant', d.before ? { id: d.before } : null, lib)}
      ${A.imageField('after', 'Photo après', d.after ? { id: d.after } : null, lib)}
      ${A.field('consent', 'Accord écrit du patient obtenu', row ? row.active : 0, { type: 'checkbox', help: 'Obligatoire pour afficher le cas sur le site.' })}
      ${A.field('sort', 'Ordre d’affichage', row ? row.sort : 100, { type: 'number' })}
    </section>
    <div class="a-sticky-actions">
      <button class="a-btn a-btn-secondary" name="action" value="save">Enregistrer le brouillon</button>
      <button class="a-btn a-btn-secondary" name="action" value="preview" formtarget="_blank">Aperçu ↗</button>
      <button class="a-btn" name="action" value="publish">Publier</button>
      ${row ? html`<button class="a-btn a-btn-danger" name="action" value="delete" data-confirm="Supprimer ce cas ?">Supprimer</button>` : ''}
    </div>
  </form>`, { wide: true });
}
router.get('/avant-apres/nouveau', (req, res) => caseForm(req, res, null));
router.get('/avant-apres/:id', (req, res, next) => { const row = db.prepare('SELECT * FROM cases WHERE id = ?').get(Number(req.params.id)); if (!row) return next(); caseForm(req, res, row); });
async function saveCase(req, res, row) {
  const action = req.body.action || 'save';
  if (row && action === 'delete') { db.prepare('DELETE FROM cases WHERE id = ?').run(row.id); return res.redirect('/admin/avant-apres?ok=deleted'); }
  const fm = files(req);
  const before = await readImage(req, 'before', fm);
  const after = await readImage(req, 'after', fm);
  const data = { title: String(req.body.title || '').trim(), text: String(req.body.text || '').trim(), before: before?.id || null, after: after?.id || null };
  const active = req.body.consent ? 1 : 0;
  let id = row?.id;
  if (!row) id = db.prepare('INSERT INTO cases (sort, active, draft, updated_at, updated_by) VALUES (?,?,?,?,?)').run(Number(req.body.sort) || 100, active, S(data), now(), who(req)).lastInsertRowid;
  else db.prepare('UPDATE cases SET sort = ?, active = ?, draft = ?, updated_at = ?, updated_by = ? WHERE id = ?').run(Number(req.body.sort) || 100, active, S(data), now(), who(req), row.id);
  if (action === 'publish') { db.prepare('UPDATE cases SET published = draft, draft = NULL WHERE id = ?').run(id); return res.redirect(`/admin/avant-apres/${id}?ok=published`); }
  if (action === 'preview') return res.redirect(`${pages.avantapres.path}?apercu`);
  res.redirect(`/admin/avant-apres/${id}?ok=saved`);
}
router.post('/avant-apres', (req, res) => saveCase(req, res, null));
router.post('/avant-apres/:id', (req, res, next) => { const row = db.prepare('SELECT * FROM cases WHERE id = ?').get(Number(req.params.id)); if (!row) return next(); saveCase(req, res, row); });

// ================================================================ Vidéos
const placements = [['videos', 'Page Vidéos uniquement'], ...Object.entries(pages).filter(([k, p]) => p.treatment || ['traitements', 'parcours', 'urgences'].includes(k)).map(([k, p]) => [k, `Page « ${p.title} » (et page Vidéos)`])];
function youtubeId(s) {
  const t = String(s || '').trim();
  const m = t.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{11}$/.test(t) ? t : null;
}
router.get('/videos', (req, res) => {
  const rows = db.prepare('SELECT * FROM videos ORDER BY sort, id').all();
  render(req, res, 'Vidéos', 'videos', html`<div class="a-head-row"><h1>Vidéos</h1><a class="a-btn" href="/admin/videos/nouvelle">+ Ajouter une vidéo</a></div>
  <p class="a-lead">Chaque vidéo est présentée avec la question concrète à laquelle elle répond, sur la page choisie.</p>
  <section class="a-card"><ul class="a-list">${rows.map((r) => html`<li><a href="/admin/videos/${r.id}"><img class="a-thumb" src="https://i.ytimg.com/vi/${r.youtube_id}/default.jpg" alt=""><span>${r.question || r.title}</span>${!r.active ? A.statusBadge('inactive') : ''}</a></li>`)}</ul></section>`);
});
function videoForm(req, res, row) {
  render(req, res, 'Vidéo', 'videos', html`<p class="a-back"><a href="/admin/videos">← Toutes les vidéos</a></p><h1>${row ? 'Modifier la vidéo' : 'Ajouter une vidéo'}</h1>
  ${req.query.erreur ? html`<p class="a-flash a-flash-error">Lien YouTube non reconnu.</p>` : ''}
  <form method="post" class="a-form a-card">${A.csrfField(req.csrf)}
    ${A.field('youtube', 'Lien YouTube', row ? `https://www.youtube.com/watch?v=${row.youtube_id}` : '', { required: true, placeholder: 'https://www.youtube.com/watch?v=…' })}
    ${A.field('title', 'Titre de la vidéo', row?.title, { required: true })}
    ${A.field('question', 'Question à laquelle elle répond', row?.question, { help: 'Ex. : « Que faire les premiers jours après la pose des bagues ? »' })}
    ${A.field('summary', 'Résumé en une phrase', row?.summary, { type: 'textarea', rows: 2 })}
    ${A.field('placement', 'Où l’afficher ?', row?.placement || 'videos', { type: 'select', options: placements })}
    <div class="a-two">${A.field('sort', 'Ordre', row?.sort ?? 100, { type: 'number' })}${A.field('active', 'Visible sur le site', row ? row.active : 1, { type: 'checkbox' })}</div>
    <div class="a-sticky-actions"><button class="a-btn" name="action" value="save">Enregistrer et publier</button>${row ? html`<button class="a-btn a-btn-danger" name="action" value="delete" data-confirm="Supprimer cette vidéo ?">Supprimer</button>` : ''}</div>
  </form>`);
}
router.get('/videos/nouvelle', (req, res) => videoForm(req, res, null));
router.get('/videos/:id', (req, res, next) => { const row = db.prepare('SELECT * FROM videos WHERE id = ?').get(Number(req.params.id)); if (!row) return next(); videoForm(req, res, row); });
function saveVideo(req, res, row) {
  if (row && req.body.action === 'delete') { db.prepare('DELETE FROM videos WHERE id = ?').run(row.id); return res.redirect('/admin/videos?ok=deleted'); }
  const yid = youtubeId(req.body.youtube);
  if (!yid) return res.redirect(row ? `/admin/videos/${row.id}?erreur=1` : '/admin/videos/nouvelle?erreur=1');
  const placement = placements.some(([k]) => k === req.body.placement) ? req.body.placement : 'videos';
  const vals = [yid, String(req.body.title || '').trim(), String(req.body.question || '').trim(), String(req.body.summary || '').trim(), placement, Number(req.body.sort) || 100, req.body.active ? 1 : 0];
  if (row) db.prepare('UPDATE videos SET youtube_id=?, title=?, question=?, summary=?, placement=?, sort=?, active=? WHERE id = ?').run(...vals, row.id);
  else db.prepare('INSERT INTO videos (youtube_id, title, question, summary, placement, sort, active) VALUES (?,?,?,?,?,?,?)').run(...vals);
  res.redirect('/admin/videos?ok=published');
}
router.post('/videos/nouvelle', (req, res) => saveVideo(req, res, null));
router.post('/videos/:id', (req, res, next) => { const row = db.prepare('SELECT * FROM videos WHERE id = ?').get(Number(req.params.id)); if (!row) return next(); saveVideo(req, res, row); });

// ================================================================ Médiathèque
function mediaUsage(id) {
  const pat = `%"id":${id}%`;
  const n = db.prepare('SELECT COUNT(*) n FROM blocks WHERE published LIKE ? OR draft LIKE ?').get(pat, pat).n
    + db.prepare('SELECT COUNT(*) n FROM posts WHERE published LIKE ? OR draft LIKE ?').get(pat, pat).n
    + db.prepare('SELECT COUNT(*) n FROM cases WHERE published LIKE ? OR draft LIKE ? OR published LIKE ? OR draft LIKE ? OR published LIKE ? OR draft LIKE ?')
      .get(`%"before":${id},%`, `%"before":${id},%`, `%"after":${id}}%`, `%"after":${id}}%`, `%"after":${id},%`, `%"after":${id},%`).n;
  return n;
}
router.get('/medias', (req, res) => {
  const lib = library();
  render(req, res, 'Photos', 'medias', html`<h1>Photos du cabinet</h1>
  <p class="a-lead">Pour changer la photo d’une page, ouvrez la page dans « Textes & photos ». Ici, vous pouvez ajouter des photos, corriger leur description et leur cadrage.</p>
  <form class="a-card a-upload" method="post" action="/admin/medias" enctype="multipart/form-data">${A.csrfField(req.csrf)}
    <label class="a-btn a-btn-secondary a-file">Choisir des photos<input type="file" name="files" accept="image/jpeg,image/png,image/webp" multiple required></label>
    <button class="a-btn" type="submit">Ajouter</button>
    <p class="a-help">JPEG, PNG ou WebP, 25 Mo maximum. Les versions optimisées pour mobile sont créées automatiquement.</p>
  </form>
  <div class="a-media-grid">${lib.map((m) => html`<a class="a-media" href="/admin/medias/${m.id}"><img src="/media/${m.slug}-${m.widths[0]}.jpg" alt="" loading="lazy" style="object-position:${m.focal}"><span>${m.alt || m.original_name || 'Sans description'}</span><span class="a-dim">${m.width}×${m.height}${m.width < 1200 ? ' · basse définition' : ''}</span></a>`)}</div>`, { wide: true });
});
router.post('/medias', async (req, res) => {
  for (const f of req.files || []) await media.ingest(f.buffer, { name: f.originalname, user: who(req) });
  res.redirect('/admin/medias?ok=uploaded');
});
router.get('/medias/:id', (req, res, next) => {
  const m = media.getMedia(req.params.id);
  if (!m) return next();
  const used = mediaUsage(m.id);
  render(req, res, 'Photo', 'medias', html`<p class="a-back"><a href="/admin/medias">← Toutes les photos</a></p><h1>Photo</h1>
  <form method="post" class="a-form a-card">${A.csrfField(req.csrf)}
    <p class="a-help">Cliquez sur la photo pour indiquer le point important (visage, sujet) : il restera visible quel que soit le cadrage.</p>
    <div class="a-focal" data-focal><img src="/media/${m.slug}-${m.widths[Math.min(1, m.widths.length - 1)]}.jpg" alt=""><span class="a-focal-dot" style="left:${m.focal.split(' ')[0]};top:${m.focal.split(' ')[1]}"></span></div>
    <input type="hidden" name="focal" value="${m.focal}" data-focal-input>
    <div class="a-focal-previews" aria-hidden="true"><img src="/media/${m.slug}-${m.widths[0]}.jpg" alt="" style="object-position:${m.focal}" data-focal-preview class="r1"><img src="/media/${m.slug}-${m.widths[0]}.jpg" alt="" style="object-position:${m.focal}" data-focal-preview class="r2"><img src="/media/${m.slug}-${m.widths[0]}.jpg" alt="" style="object-position:${m.focal}" data-focal-preview class="r3"></div>
    ${A.field('alt', 'Description par défaut', m.alt)}
    <p class="a-help">${m.width}×${m.height} px · ${m.original_name || ''} · utilisée ${used} fois</p>
    <div class="a-sticky-actions"><button class="a-btn" name="action" value="save">Enregistrer</button>
    ${used ? '' : html`<button class="a-btn a-btn-danger" name="action" value="delete" data-confirm="Supprimer cette photo ?">Supprimer</button>`}</div>
  </form>`);
});
router.post('/medias/:id', (req, res, next) => {
  const m = media.getMedia(req.params.id);
  if (!m) return next();
  if (req.body.action === 'delete') {
    if (mediaUsage(m.id)) return res.redirect(`/admin/medias/${m.id}`);
    db.prepare('DELETE FROM media WHERE id = ?').run(m.id);
    media.removeMediaFiles(m);
    return res.redirect('/admin/medias?ok=deleted');
  }
  const focal = /^\d{1,3}% \d{1,3}%$/.test(req.body.focal || '') ? req.body.focal : m.focal;
  db.prepare('UPDATE media SET alt = ?, focal = ? WHERE id = ?').run(String(req.body.alt || '').trim(), focal, m.id);
  res.redirect(`/admin/medias/${m.id}?ok=published`);
});

// ================================================================ Redirections (administrateurs)
router.get('/redirections', auth.requireAdmin, (req, res) => {
  const rows = db.prepare('SELECT * FROM redirects ORDER BY from_path').all();
  render(req, res, 'Redirections', 'redirections', html`<h1>Redirections permanentes (301)</h1>
  <p class="a-lead">Pour les anciennes adresses du site : chaque visite de l’ancienne adresse est envoyée vers la nouvelle page, et Google transfère le référencement.</p>
  <form method="post" class="a-card a-inline-form">${A.csrfField(req.csrf)}
    ${A.field('from', 'Ancienne adresse', '', { placeholder: '/ancienne-page.html', required: true })}
    ${A.field('to', 'Nouvelle adresse', '', { placeholder: '/contact', required: true })}
    <button class="a-btn" name="action" value="add">Ajouter</button>
  </form>
  <section class="a-card"><table class="a-table"><thead><tr><th>Ancienne</th><th>Nouvelle</th><th>Visites</th><th></th></tr></thead><tbody>
  ${rows.map((r) => html`<tr><td>${r.from_path}</td><td>${r.to_path}</td><td>${r.hits}</td><td><form method="post">${A.csrfField(req.csrf)}<input type="hidden" name="from" value="${r.from_path}"><button class="a-link" name="action" value="delete">Supprimer</button></form></td></tr>`)}
  </tbody></table></section>`);
});
router.post('/redirections', auth.requireAdmin, (req, res) => {
  const norm = (s) => { let t = String(s || '').trim(); try { if (/^https?:/i.test(t)) { const u = new URL(t); t = u.pathname + u.search; } } catch { /* ignore */ } return t.startsWith('/') ? t : `/${t}`; };
  if (req.body.action === 'delete') db.prepare('DELETE FROM redirects WHERE from_path = ?').run(String(req.body.from));
  else {
    const from = norm(req.body.from); const to = /^https:\/\//.test(req.body.to) ? req.body.to.trim() : norm(req.body.to);
    if (from !== '/' && from !== to) db.prepare('INSERT OR REPLACE INTO redirects (from_path, to_path, note) VALUES (?,?,?)').run(from, to, who(req));
  }
  res.redirect('/admin/redirections?ok=published');
});

// ================================================================ Comptes (administrateurs)
const tempPasswords = new Map(); // affichage unique du mot de passe provisoire, sans le faire transiter par l'URL
router.get('/comptes', auth.requireAdmin, (req, res) => {
  const users = db.prepare('SELECT * FROM users ORDER BY name').all();
  const t = tempPasswords.get(req.user.id); tempPasswords.delete(req.user.id);
  const temp = t ? html`<div class="a-flash a-flash-warn" role="status">Mot de passe provisoire pour <strong>${t.email}</strong> : <code>${t.pw}</code><br>Transmettez-le de vive voix ; il devra être changé à la première connexion. Il ne sera plus affiché.</div>` : '';
  render(req, res, 'Comptes de l’équipe', 'comptes', html`<h1>Comptes de l’équipe</h1>${temp}
  <section class="a-card"><table class="a-table"><thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Dernière connexion</th><th></th></tr></thead><tbody>
  ${users.map((u) => html`<tr${u.active ? '' : raw(' class="a-off"')}><td>${u.name}</td><td>${u.email}</td><td>${u.role === 'admin' ? 'Administrateur' : 'Éditeur'}</td><td>${u.last_login_at || '—'}</td><td>
    ${u.id !== req.user.id ? html`<form method="post" class="a-row-actions">${A.csrfField(req.csrf)}<input type="hidden" name="id" value="${u.id}">
      <button class="a-link" name="action" value="reset">Nouveau mot de passe</button>
      <button class="a-link" name="action" value="toggle">${u.active ? 'Désactiver' : 'Réactiver'}</button></form>` : html`<span class="a-dim">vous</span>`}
  </td></tr>`)}
  </tbody></table></section>
  <form method="post" class="a-card a-form-narrow">${A.csrfField(req.csrf)}<h2>Ajouter une personne</h2>
    ${A.field('name', 'Prénom et nom', '', { required: true })}
    ${A.field('email', 'E-mail', '', { type: 'email', required: true })}
    ${A.field('role', 'Rôle', 'editor', { type: 'select', options: [['editor', 'Éditeur (contenus)'], ['admin', 'Administrateur (contenus + comptes + redirections)']] })}
    <button class="a-btn" name="action" value="create">Créer le compte</button>
  </form>`);
});
router.post('/comptes', auth.requireAdmin, (req, res) => {
  const action = req.body.action;
  if (action === 'create') {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email || db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return res.redirect('/admin/comptes');
    const pw = randomPassword();
    db.prepare('INSERT INTO users (email, name, role, password_hash, must_change_password) VALUES (?,?,?,?,1)').run(email, String(req.body.name || email).trim(), req.body.role === 'admin' ? 'admin' : 'editor', auth.hashPassword(pw));
    tempPasswords.set(req.user.id, { email, pw });
    return res.redirect('/admin/comptes');
  }
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.body.id));
  if (!u || u.id === req.user.id) return res.redirect('/admin/comptes');
  if (action === 'reset') {
    const pw = randomPassword();
    db.prepare('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?').run(auth.hashPassword(pw), u.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
    tempPasswords.set(req.user.id, { email: u.email, pw });
    return res.redirect('/admin/comptes');
  }
  if (action === 'toggle') { db.prepare('UPDATE users SET active = 1 - active WHERE id = ?').run(u.id); db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id); }
  res.redirect('/admin/comptes?ok=toggled');
});

router.use((req, res) => render(req, res, 'Introuvable', '', html`<h1>Page introuvable</h1><p><a href="/admin">Retour au tableau de bord</a></p>`, { status: 404 }));

module.exports = router;
