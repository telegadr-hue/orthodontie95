'use strict';
const config = require('../config');
const { html, raw } = require('../html');
const { pages, treatmentKeys } = require('../content');
const { telHref, todayStatus, addressLine, hourRanges } = require('../store');
const { mediaUrl } = require('../media');

const icon = {
  phone: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/></svg>'),
  arrow: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/></svg>'),
  external: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'),
  pin: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'),
  close: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/></svg>'),
  send: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/></svg>'),
};

const social = {
  instagram: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.2" fill="currentColor"/></svg>'),
  facebook: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z"/></svg>'),
  youtube: raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z"/></svg>'),
};
function socialLinks(p, cls = 'social') {
  const items = [['instagram', 'Instagram', p.instagramUrl], ['facebook', 'Facebook', p.facebookUrl], ['youtube', 'YouTube', p.youtubeUrl]].filter((x) => x[2]);
  if (!items.length) return '';
  return html`<ul class="${cls}" aria-label="Réseaux sociaux">${items.map(([k, label, url]) => html`<li><a href="${url}" target="_blank" rel="noopener" aria-label="${label} (nouvel onglet)">${social[k]}<span>${label}</span></a></li>`)}</ul>`;
}

const logo = raw(`<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" width="38" height="38"><rect width="40" height="40" rx="12" fill="var(--ink)"/><path d="M11 31V19.5a9 9 0 0 1 18 0V31" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M15.2 22.6c1.5 2.1 3.1 3.1 4.8 3.1s3.3-1 4.8-3.1" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/></svg>`);

function rdvButton(p, cls = 'btn btn-primary', label = 'Prendre rendez-vous') {
  return html`<a class="${cls}" href="${p.doctolibUrl}" target="_blank" rel="noopener" data-rdv>${label}<span class="sr-only"> sur Doctolib (nouvel onglet)</span></a>`;
}

function navItems() {
  return [
    { key: 'cabinet', href: pages.cabinet.path, label: 'Le cabinet' },
    { key: 'traitements', href: pages.traitements.path, label: 'Traitements', children: [
      { key: 'traitements', href: pages.traitements.path, label: 'Tous les traitements' },
      ...treatmentKeys.map((k) => ({ key: k, href: pages[k].path, label: pages[k].nav })),
      { key: 'avantapres', href: pages.avantapres.path, label: 'Avant / après' },
      { key: 'urgences', href: pages.urgences.path, label: 'Urgences & conseils' },
    ] },
    { key: 'parcours', href: pages.parcours.path, label: '1re consultation', children: [
      { key: 'parcours', href: pages.parcours.path, label: 'Le parcours de soins' },
      { key: 'premiere', href: pages.premiere.path, label: 'Préparer ma première consultation' },
    ] },
    { key: 'honoraires', href: pages.honoraires.path, label: 'Honoraires' },
    { key: 'videos', href: pages.videos.path, label: 'Vidéos & conseils', short: true },
    { key: 'blog', href: pages.blog.path, label: 'Blog' },
    { key: 'contact', href: pages.contact.path, label: 'Accès & contact' },
  ];
}

function header(p, active) {
  const st = todayStatus(p);
  const items = navItems();
  const isActive = (it) => it.key === active || (it.children || []).some((c) => c.key === active);
  return html`
<header class="site-header" data-header>
  <div class="wrap header-wrap">
  <div class="bar">
    <a class="brand" href="/">
      ${logo}
      <span class="brand-text"><span class="brand-name">Wanono &amp; Telegat</span><span class="brand-sub">Orthodontie · Montmorency</span></span><span class="sr-only"> — accueil</span>
    </a>
    <nav class="primary-nav" id="menu" aria-label="Menu principal" data-menu>
      <ul>
        ${items.map((it) => it.children ? html`
        <li class="has-sub${isActive(it) ? ' is-active' : ''}">
          <button type="button" class="sub-toggle" aria-expanded="false" aria-controls="sub-${it.key}" data-sub>${it.label}<svg aria-hidden="true" viewBox="0 0 12 12" width="10" height="10"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>
          <ul class="sub" id="sub-${it.key}">
            ${it.children.map((c) => html`<li><a href="${c.href}"${c.key === active ? raw(' aria-current="page"') : ''}>${c.label}</a></li>`)}
          </ul>
        </li>` : html`<li${isActive(it) ? raw(' class="is-active"') : ''}><a href="${it.href}"${it.key === active ? raw(' aria-current="page"') : ''}>${it.label}</a></li>`)}
      </ul>
      <div class="menu-extra">
        ${rdvButton(p, 'btn btn-primary btn-block')}
        <a class="btn btn-ghost btn-block" href="${telHref(p.phone)}">${icon.phone} ${p.phone}</a>
        <p class="menu-hours"><span class="status-dot${st.open ? ' is-open' : ''}" aria-hidden="true"></span>${st.day} : ${st.text}${st.hasRange ? (st.open ? ' · ouvert' : ' · fermé actuellement') : ''}</p>
      </div>
    </nav>
    <div class="header-actions">
      <a class="header-tel" href="${telHref(p.phone)}" aria-label="Appeler le ${p.phone}">${icon.phone}<span>${p.phone}</span></a>
      ${rdvButton(p, 'btn btn-primary header-rdv')}
    </div>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="menu" data-menu-toggle>
      <span class="menu-toggle-bars" aria-hidden="true"></span><span class="menu-toggle-label">Menu</span>
    </button>
  </div>
  </div>
</header>`;
}

function footer(p, blocksFooter = {}) {
  return html`
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <a class="brand brand-light" href="/">${logo}<span class="brand-text"><span class="brand-name">Wanono &amp; Telegat</span><span class="brand-sub">Orthodontie · Montmorency</span></span></a>
      <p class="footer-quote">Au service de votre sourire, et bien plus, depuis 2004.</p>
      ${socialLinks(p, 'social social-footer')}
      ${rdvButton(p, 'btn btn-primary')}
    </div>
    <div>
      <h2 class="footer-title">Coordonnées</h2>
      <address>
        ${p.street}<br>${p.postalCode} ${p.city}<br>
        <span class="muted">${p.access}</span><br>
        <a href="${telHref(p.phone)}">${p.phone}</a><br>
        <a href="mailto:${p.email}">${p.email}</a>
      </address>
    </div>
    <div>
      <h2 class="footer-title">Horaires</h2>
      <dl class="hours hours-compact">
        ${p.hours.map((h) => html`<div><dt>${h.day}</dt><dd>${h.text}</dd></div>`)}
      </dl>
    </div>
    <div>
      <h2 class="footer-title">Le site</h2>
      <ul class="footer-links">
        <li><a href="${pages.cabinet.path}">Le cabinet</a></li>
        <li><a href="${pages.traitements.path}">Traitements</a></li>
        <li><a href="${pages.avantapres.path}">Avant / après</a></li>
        <li><a href="${pages.faq.path}">Questions fréquentes</a></li>
        <li><a href="${pages.premiere.path}">Préparer ma 1re consultation</a></li>
        <li><a href="${pages.urgences.path}">Urgences & conseils</a></li>
        <li><a href="${pages.videos.path}">Vidéos & conseils</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap footer-legal">
    <p>© ${new Date().getFullYear()} ${p.name} — Orthodontistes qualifiés, exercice exclusif.</p>
    <p><a href="${pages.mentions.path}">Mentions légales</a> · <a href="${pages.confidentialite.path}">Confidentialité</a></p>
  </div>
</footer>`;
}

function chat(p) {
  return html`
<div class="mobile-bar" data-mobile-bar>
  ${rdvButton(p, 'btn btn-primary mobile-rdv')}
  <a class="mobile-icon" href="${telHref(p.phone)}" aria-label="Appeler le cabinet au ${p.phone}">${icon.phone}</a>
  <button class="mobile-icon q-mini" type="button" aria-controls="q-panel" aria-expanded="false" data-q-open aria-label="Poser une question à l’assistant Q">Q</button>
</div>
<button class="q-fab" type="button" aria-controls="q-panel" aria-expanded="false" data-q-open><span aria-hidden="true">Q</span><span class="q-fab-label">Une question ?</span><span class="sr-only"> Ouvrir l’assistant Q</span></button>
<section class="q-panel" id="q-panel" role="dialog" aria-modal="false" aria-labelledby="q-title" hidden data-q-panel>
  <header class="q-head">
    <span class="q-avatar" aria-hidden="true">Q</span>
    <div><h2 id="q-title">Q, l’assistant du cabinet</h2><p>Répond à partir des informations du cabinet</p></div>
    <button type="button" class="q-reset" data-q-reset hidden aria-label="Nouvelle conversation" title="Nouvelle conversation"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button type="button" class="q-close" data-q-close aria-label="Fermer l’assistant">${icon.close}</button>
  </header>
  <p class="q-warning"><strong>Ne saisissez aucune donnée personnelle ou de santé</strong> (nom, date de naissance, symptômes…). Pour votre situation personnelle, contactez le cabinet. <a href="/confidentialite">Confidentialité</a></p>
  <div class="q-log" data-q-log aria-live="polite">
    <div class="q-msg q-bot"><p>Bonjour, je suis Q. Posez-moi vos questions sur les traitements, la première consultation, les tarifs ou un souci avec votre appareil : je vous aide à y voir plus clair.</p></div>
    <div class="q-suggestions" data-q-suggestions>
      <button type="button" data-q-suggest>Je voudrais un traitement discret</button>
      <button type="button" data-q-suggest>Mon enfant a besoin d’un appareil ?</button>
      <button type="button" data-q-suggest>Comment se passe la première consultation ?</button>
      <button type="button" data-q-suggest>Quels sont vos horaires ?</button>
    </div>
  </div>
  <form class="q-form" data-q-form>
    <label class="sr-only" for="q-input">Votre question</label>
    <input id="q-input" name="message" maxlength="400" autocomplete="off" placeholder="Votre question…" required>
    <button type="submit" aria-label="Envoyer">${icon.send}</button>
  </form>
  <footer class="q-foot">
    ${rdvButton(p, 'btn btn-primary btn-small')}
    <a href="${pages.faq.path}">Questions fréquentes</a>
    <a href="${telHref(p.phone)}">${p.phone}</a>
  </footer>
  <template data-q-fallback>
    <div class="q-msg q-bot q-fallback">
      <p data-q-fallback-text>L’assistant n’est pas disponible pour le moment.</p>
      <p>Retrouvez les réponses du cabinet dans les <a href="${pages.faq.path}">questions fréquentes</a>, ou contactez-nous :</p>
      <p><a href="${telHref(p.phone)}">${p.phone}</a> · ${addressLine(p)}</p>
    </div>
  </template>
</section>`;
}

function jsonLd(obj) {
  return raw(`<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`);
}

function businessLd(p, image) {
  const dayMap = { Lundi: 'Monday', Mardi: 'Tuesday', Mercredi: 'Wednesday', Jeudi: 'Thursday', Vendredi: 'Friday', Samedi: 'Saturday', Dimanche: 'Sunday' };
  const opening = [];
  for (const h of p.hours) {
    for (const r of hourRanges(h.text)) opening.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: dayMap[h.day], opens: r.opens, closes: r.closes });
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'Dentist',
    '@id': `${config.siteUrl}/#cabinet`,
    name: p.name,
    description: "Cabinet d'orthodontie exclusive : orthodontie de l'enfant, de l'adolescent et de l'adulte, bagues et aligneurs transparents.",
    url: config.siteUrl + '/',
    telephone: '+33' + p.phone.replace(/\D/g, '').replace(/^0/, ''),
    email: p.email,
    image: image ? config.siteUrl + image : undefined,
    address: { '@type': 'PostalAddress', streetAddress: p.street, postalCode: p.postalCode, addressLocality: p.city, addressRegion: "Val-d'Oise", addressCountry: 'FR' },
    geo: p.lat && p.lng ? { '@type': 'GeoCoordinates', latitude: Number(p.lat), longitude: Number(p.lng) } : undefined,
    openingHoursSpecification: opening,
    areaServed: ['Montmorency', 'Enghien-les-Bains', 'Soisy-sous-Montmorency', 'Deuil-la-Barre', 'Groslay', 'Saint-Gratien'].map((n) => ({ '@type': 'City', name: n })),
    sameAs: [p.instagramUrl, p.facebookUrl, p.youtubeUrl].filter(Boolean),
  };
}

/**
 * Page complète.
 * opts: title, description, path, active, body, practice, preview, ld (array), image (media), noindex, pageClass
 */
function layout(o) {
  const p = o.practice;
  const v = config.assetVersion;
  const canonical = config.siteUrl + (o.path || '/');
  const noindex = !config.indexing || o.preview || o.noindex;
  const ogImage = o.image ? config.siteUrl + mediaUrl(o.image, 1200) : null;
  return html`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${o.title}</title>
<meta name="description" content="${o.description}">
${noindex ? raw('<meta name="robots" content="noindex, nofollow">') : ''}
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="Cabinet d'orthodontie Wanono &amp; Telegat">
<meta property="og:title" content="${o.title}">
<meta property="og:description" content="${o.description}">
<meta property="og:url" content="${canonical}">
${ogImage ? html`<meta property="og:image" content="${ogImage}">` : ''}
<meta name="theme-color" content="#f6f5f1">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/inter-tight-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v=${v}">
${(o.ld || []).map(jsonLd)}
<script src="/js/site.js?v=${v}" defer></script>
</head>
<body class="${o.pageClass || ''}">
${o.preview ? html`<div class="preview-banner" role="status"><strong>Aperçu</strong> — brouillon non publié, visible uniquement par l’équipe. <a href="${o.adminLink || '/admin'}">Retour à l’administration</a></div>` : ''}
<a class="skip-link" href="#contenu">Aller au contenu</a>
${header(p, o.active)}
<main id="contenu" tabindex="-1">
${o.body}
</main>
${footer(p)}
${chat(p)}
</body>
</html>`;
}

module.exports = { socialLinks, layout, rdvButton, icon, businessLd, jsonLd, navItems };
