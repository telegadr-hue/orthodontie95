'use strict';
const sanitizeHtml = require('sanitize-html');
const { db, J, getSetting, allBlocks } = require('./db');
const { pages } = require('./content');
const { getMedia } = require('./media');
const { esc } = require('./html');

// ---------- Nettoyage du texte riche (éditeur Trix)
function cleanRich(input) {
  return sanitizeHtml(String(input || ''), {
    allowedTags: ['p', 'h2', 'h3', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'br', 'blockquote'],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    transformTags: {
      div: 'p', h1: 'h2', b: 'strong', i: 'em',
      a: (tagName, attribs) => ({ tagName, attribs: { href: attribs.href } }),
    },
    exclusiveFilter: (frame) => frame.tag === 'p' && !frame.text.trim() && !frame.mediaChildren?.length && frame.tag !== 'br',
  }).replace(/<p>(\s|<br \/>|<br>)*<\/p>/g, '').trim();
}

function plain(htmlStr) {
  return sanitizeHtml(String(htmlStr || '').replace(/<\/(p|li|h2|h3)>/g, '$&\n'), { allowedTags: [], allowedAttributes: {} })
    .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim();
}

// ---------- Coordonnées du cabinet
function practice() {
  return getSetting('practice');
}
function addressLine(p) { return `${p.street}, ${p.postalCode} ${p.city}`; }
function accessLine(p) {
  return [p.access, p.showDoorCode && p.doorCode ? `Code d’entrée : ${p.doorCode}.` : ''].filter(Boolean).join(' ');
}
function hoursText(p) {
  return p.hours.map((h) => `${h.day.toLowerCase()} : ${h.text}`).join(' ; ') + '.' + (p.hoursNote ? ` ${p.hoursNote}` : '');
}
function telHref(phone) { return 'tel:+33' + String(phone).replace(/\D/g, '').replace(/^0/, ''); }

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
function parisNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (t) => parts.find((x) => x.type === t)?.value;
  const wd = get('weekday');
  return { day: wd.charAt(0).toUpperCase() + wd.slice(1), minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}
function todayStatus(p, date) {
  const { day, minutes } = parisNow(date);
  const h = p.hours.find((x) => x.day === day);
  if (!h) return { day, text: '', open: false };
  const list = hourRanges(h.text);
  const open = list.some((r) => minutes >= r.start && minutes < r.end);
  return { day, text: h.text, open, hasRange: list.length > 0 };
}
/** « 9h – 13h30 / 14h30 – 19h30 » → [{start, end, opens:'09:00', closes:'13:30'}, …] (minutes depuis minuit) */
function hourRanges(text) {
  const out = [];
  const re = /(\d{1,2})\s*[h:]\s*(\d{2})?\s*[–-]\s*(\d{1,2})\s*[h:]\s*(\d{2})?/g;
  let m;
  while ((m = re.exec(String(text || '')))) {
    const pad = (n) => String(n).padStart(2, '0');
    out.push({
      start: Number(m[1]) * 60 + Number(m[2] || 0), end: Number(m[3]) * 60 + Number(m[4] || 0),
      opens: `${pad(m[1])}:${m[2] || '00'}`, closes: `${pad(m[3])}:${m[4] || '00'}`,
    });
  }
  return out;
}

/** Remplace {{telephone}}, {{adresse}}, {{acces}}, {{horaires}}, {{doctolib}}, {{email}} */
function fill(str, p, mode = 'html') {
  if (!str || !p) return str || '';
  const H = mode === 'html';
  const map = {
    telephone: H ? `<a href="${telHref(p.phone)}">${esc(p.phone)}</a>` : p.phone,
    adresse: H ? esc(addressLine(p)) : addressLine(p),
    acces: H ? esc(accessLine(p)) : accessLine(p),
    horaires: H ? esc(hoursText(p)) : hoursText(p),
    doctolib: H ? `<a href="${esc(p.doctolibUrl)}" target="_blank" rel="noopener">Doctolib</a>` : p.doctolibUrl,
    email: H ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : p.email,
  };
  return String(str).replace(/\{\{\s*(telephone|adresse|acces|horaires|doctolib|email)\s*\}\}/g, (_, k) => map[k]);
}

// ---------- Contenus de page
/** Retourne un accès aux champs d'une page. preview=true : brouillons inclus. */
function pageContent(pageKey, preview = false) {
  const blocks = allBlocks();
  const page = pages[pageKey];
  const out = {};
  for (const [field, def] of Object.entries(page.sections)) {
    const b = blocks[`${pageKey}.${field}`];
    let v = b ? (preview && b.draft !== null && b.draft !== undefined ? b.draft : b.published) : undefined;
    if (v === undefined) v = def.type === 'image' ? null : def.default;
    if (def.type === 'image') v = v && v.id ? { media: getMedia(v.id), alt: v.alt } : null;
    out[field] = v;
  }
  return out;
}
function pendingDrafts(pageKey) {
  const rows = db.prepare('SELECT key FROM blocks WHERE key LIKE ? AND draft IS NOT NULL').all(`${pageKey}.%`);
  return rows.map((r) => r.key);
}

// ---------- FAQ
function faqList({ preview = false, includeInactive = false, publicOnly = false } = {}) {
  return db.prepare('SELECT * FROM faq ORDER BY sort, id').all().map((r) => {
    const data = preview && r.draft ? J(r.draft) : J(r.published);
    return { id: r.id, category: r.category, sort: r.sort, active: !!r.active, verbatim: !!r.verbatim, isPublic: r.public !== 0, link: r.link || '', hasDraft: !!r.draft, published: J(r.published), draft: J(r.draft), ...(data || {}) };
  }).filter((f) => f.question && (includeInactive || f.active) && (!publicOnly || f.isPublic));
}

// ---------- Vidéos, cas, articles
function videos(placement) {
  const q = placement ? 'SELECT * FROM videos WHERE active = 1 AND placement = ? ORDER BY sort, id' : 'SELECT * FROM videos WHERE active = 1 ORDER BY sort, id';
  return placement ? db.prepare(q).all(placement) : db.prepare(q).all();
}
function cases(preview = false) {
  return db.prepare('SELECT * FROM cases WHERE active = 1 ORDER BY sort, id').all().map((r) => {
    const d = preview && r.draft ? J(r.draft) : J(r.published);
    if (!d) return null;
    return { id: r.id, ...d, beforeMedia: getMedia(d.before), afterMedia: getMedia(d.after) };
  }).filter((c) => c && c.beforeMedia && c.afterMedia);
}
function postFromRow(r, preview = false) {
  const d = preview && r.draft ? J(r.draft) : J(r.published);
  if (!d) return null;
  return { id: r.id, slug: r.slug, status: r.status, published_at: r.published_at, updated_at: r.updated_at, ...d, coverMedia: d.cover ? getMedia(d.cover.id) : null };
}
function publishedPosts() {
  return db.prepare("SELECT * FROM posts WHERE status = 'published' ORDER BY published_at DESC").all().map((r) => postFromRow(r)).filter(Boolean);
}
function postBySlug(slug, preview = false) {
  const r = db.prepare('SELECT * FROM posts WHERE slug = ?').get(slug);
  if (!r) return null;
  if (!preview && r.status !== 'published') return null;
  return postFromRow(r, preview);
}

function villeFromRow(r, preview = false) {
  const d = preview && r.draft ? J(r.draft) : J(r.published);
  if (!d) return null;
  return { id: r.id, slug: r.slug, status: r.status, published_at: r.published_at, updated_at: r.updated_at, ...d, photoMedia: d.photo ? getMedia(d.photo.id) : null };
}
function publishedVilles() {
  return db.prepare("SELECT * FROM villes WHERE status = 'published' ORDER BY sort, id").all().map((r) => villeFromRow(r)).filter(Boolean);
}
function villeBySlug(slug, preview = false) {
  const r = db.prepare('SELECT * FROM villes WHERE slug = ?').get(slug);
  if (!r || (!preview && r.status !== 'published')) return null;
  return villeFromRow(r, preview);
}

module.exports = {
  publishedVilles, villeBySlug,
  cleanRich, plain, practice, addressLine, accessLine, hoursText, telHref, todayStatus, hourRanges, fill, DAYS,
  pageContent, pendingDrafts, faqList, videos, cases, publishedPosts, postBySlug, postFromRow,
};
