'use strict';
/**
 * Mesure d'audience intégrée, sans cookie ni stockage sur l'appareil du visiteur, sans adresse IP conservée.
 * Seuls des compteurs agrégés par jour sont enregistrés (table stats), conservés 25 mois.
 * Conforme aux conditions d'exemption de consentement de la CNIL pour la mesure d'audience.
 */
const { db } = require('./db');
const { pages } = require('./content');

db.exec(`CREATE TABLE IF NOT EXISTS stats (
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  key TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, key, path)
)`);

const KINDS = new Set(['pv', 'visit', 'device', 'rdv', 'call', 'video', 'print', 'qopen', 'q', 'q_outcome']);
const ZONES = new Set(['en-tête', 'menu', 'haut de page', 'contenu', 'encadré latéral', 'bloc accès', 'bandeau final', 'pied de page', 'barre mobile', 'bulle Q']);
const KNOWN_PATHS = new Set(Object.values(pages).map((p) => p.path));

const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
const upsert = db.prepare(`INSERT INTO stats (day, kind, key, path, n) VALUES (?,?,?,?,1)
  ON CONFLICT(day, kind, key, path) DO UPDATE SET n = n + 1`);

function record(kind, key = '', path = '') {
  if (!KINDS.has(kind)) return;
  upsert.run(today(), kind, String(key).slice(0, 80), String(path).slice(0, 120));
  if (Math.random() < 0.002) db.prepare("DELETE FROM stats WHERE day < date('now', '-25 months')").run();
}

/** Ne garde que les adresses du site (évite d'enregistrer n'importe quelle URL envoyée). */
function cleanPath(p) {
  let path = String(p || '/').split('?')[0].split('#')[0];
  try { path = decodeURIComponent(path); } catch { /* brut */ }
  if (path.length > 1) path = path.replace(/\/+$/, '');
  if (KNOWN_PATHS.has(path)) return path;
  const m = path.match(/^\/blog\/([a-z0-9-]{1,90})$/);
  if (m && db.prepare("SELECT 1 FROM posts WHERE slug = ? AND status = 'published'").get(m[1])) return path;
  return null;
}

/** Provenance d'une visite à partir du référent (domaine uniquement). */
function sourceOf(referrer, host) {
  if (!referrer) return 'Accès direct';
  let h;
  try { h = new URL(referrer).hostname.toLowerCase().replace(/^www\./, ''); } catch { return 'Accès direct'; }
  if (!h || h === String(host || '').toLowerCase().replace(/^www\./, '')) return null; // navigation interne
  if (/(^|\.)(google|bing|qwant|duckduckgo|ecosia|yahoo|lilo|brave|startpage)\./.test(h) || /^(search|recherche)\./.test(h)) return 'Moteurs de recherche';
  if (/doctolib\./.test(h)) return 'Doctolib';
  if (/(facebook|instagram|linkedin|twitter|tiktok|pinterest|youtube|snapchat)\.|^t\.co$|^x\.com$|^l\.instagram|^lm\.facebook/.test(h)) return 'Réseaux sociaux & YouTube';
  return `Site : ${h.slice(0, 60)}`;
}

const BOT = /bot|crawl|spider|slurp|lighthouse|preview|facebookexternalhit|embedly|monitor|pingdom|uptime|curl|wget|python|axios|node-fetch/i;
function isBot(ua) {
  if (!ua) return true;
  if (/HeadlessChrome/.test(ua) && !process.env.STATS_ALLOW_HEADLESS) return true;
  return BOT.test(ua);
}

// Limitation simple pour éviter le remplissage artificiel (en mémoire, aucune IP conservée sur disque)
const hits = new Map();
function allowed(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  if (list.length >= 300) return false;
  list.push(now); hits.set(ip, list);
  if (hits.size > 10_000) hits.clear();
  return true;
}

/** Traite un signal envoyé par le navigateur. */
function collect(body, { ua, ip, host, isTeam }) {
  if (!body || typeof body !== 'object' || isTeam || isBot(ua) || !allowed(ip)) return;
  const path = cleanPath(body.p);
  if (!path) return;
  if (body.t === 'pv') {
    record('pv', '', path);
    const src = sourceOf(body.r, host);
    if (src) {
      record('visit', src, path);
      record('device', Number(body.w) && Number(body.w) < 900 ? 'Mobile' : 'Ordinateur');
    }
    return;
  }
  if (body.t === 'ev') {
    const e = String(body.e || '');
    if (e === 'rdv' || e === 'call') record(e, ZONES.has(body.k) ? body.k : 'contenu', path);
    else if (e === 'video' && /^[A-Za-z0-9_-]{11}$/.test(body.k || '')) record('video', body.k, path);
    else if (e === 'print' || e === 'qopen') record(e, '', path);
  }
}

// ------------------------------------------------------------- Lecture pour l'écran Statistiques
function range(days) {
  const end = new Date();
  const fmt = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(d);
  const from = new Date(end.getTime() - (days - 1) * 86400_000);
  const prevFrom = new Date(from.getTime() - days * 86400_000);
  const prevTo = new Date(from.getTime() - 86400_000);
  const list = [];
  for (let i = 0; i < days; i++) list.push(fmt(new Date(from.getTime() + i * 86400_000)));
  return { from: fmt(from), to: fmt(end), prevFrom: fmt(prevFrom), prevTo: fmt(prevTo), days: list };
}
const sum = (kind, from, to, extra = '') => db.prepare(`SELECT COALESCE(SUM(n), 0) n FROM stats WHERE kind = ? AND day BETWEEN ? AND ? ${extra}`).get(kind, from, to).n;
const byKey = (kind, from, to, col = 'key') => db.prepare(`SELECT ${col} k, SUM(n) n FROM stats WHERE kind = ? AND day BETWEEN ? AND ? GROUP BY ${col} ORDER BY n DESC`).all(kind, from, to);
function daily(kind, r) {
  const m = new Map(db.prepare('SELECT day, SUM(n) n FROM stats WHERE kind = ? AND day BETWEEN ? AND ? GROUP BY day').all(kind, r.from, r.to).map((x) => [x.day, x.n]));
  return r.days.map((d) => ({ day: d, n: m.get(d) || 0 }));
}

function report(days) {
  const r = range(days);
  const kpi = (kind, extra) => ({ now: sum(kind, r.from, r.to, extra), prev: sum(kind, r.prevFrom, r.prevTo, extra) });
  return {
    range: r,
    visits: kpi('visit'), views: kpi('pv'), rdv: kpi('rdv'), calls: kpi('call'), questions: kpi('q_outcome'),
    unanswered: kpi('q_outcome', "AND key = 'sans réponse'"),
    dailyVisits: daily('visit', r), dailyRdv: daily('rdv', r),
    pages: byKey('pv', r.from, r.to, 'path'), rdvByPage: byKey('rdv', r.from, r.to, 'path'),
    sources: byKey('visit', r.from, r.to), devices: byKey('device', r.from, r.to),
    zones: byKey('rdv', r.from, r.to), callZones: byKey('call', r.from, r.to),
    topics: byKey('q', r.from, r.to), outcomes: byKey('q_outcome', r.from, r.to),
    videos: byKey('video', r.from, r.to), prints: sum('print', r.from, r.to), qopen: sum('qopen', r.from, r.to),
  };
}

module.exports = { record, collect, cleanPath, sourceOf, report };
