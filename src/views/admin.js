'use strict';
const config = require('../config');
const { html, raw, esc } = require('../html');
const { pages, treatmentKeys } = require('../content');
const { getMedia } = require('../media');

const v = () => config.assetVersion;

const NAV = [
  ['/admin', 'Tableau de bord', 'dashboard'],
  ['/admin/statistiques', 'Statistiques', 'stats'],
  ['/admin/coordonnees', 'Coordonnées & horaires', 'coordonnees'],
  ['/admin/pages', 'Textes & photos', 'pages'],
  ['/admin/blog', 'Blog', 'blog'],
  ['/admin/villes', 'Pages par ville', 'villes'],
  ['/admin/faq', 'FAQ & bulle Q', 'faq'],
  ['/admin/conversations', 'Conversations de Q', 'conversations'],
  ['/admin/assistant', 'Réglages de Q', 'assistant'],
  ['/admin/avant-apres', 'Avant / après', 'cases'],
  ['/admin/videos', 'Vidéos', 'videos'],
  ['/admin/medias', 'Photos', 'medias'],
  ['/admin/redirections', 'Redirections', 'redirections', true],
  ['/admin/comptes', 'Comptes de l’équipe', 'comptes', true],
];

function adminLayout({ title, user, active, body, flash, csrf, wide }) {
  return html`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title} · Espace cabinet</title>
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/img/favicon-32.png" type="image/png" sizes="32x32"><link rel="icon" href="/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="stylesheet" href="/css/admin.css?v=${v()}">
${csrf ? html`<meta name="csrf" content="${csrf}">` : ''}
<link rel="stylesheet" href="/vendor/trix/trix.css">
<script src="/vendor/trix/trix.umd.min.js" defer></script>
<script src="/js/admin.js?v=${v()}" defer></script>
</head>
<body>
${user ? html`<header class="a-top">
  <a class="a-brand" href="/admin">Espace cabinet</a>
  <button class="a-menu-btn" type="button" aria-expanded="false" aria-controls="a-nav" data-a-menu>Menu</button>
  <a class="a-site" href="/" target="_blank" rel="noopener">Voir le site ↗</a>
</header>
<div class="a-shell">
  <nav class="a-nav" id="a-nav" aria-label="Administration">
    <ul>${NAV.filter((n) => !n[3] || user.role === 'admin').map(([href, label, key]) => html`<li><a href="${href}"${key === active ? raw(' aria-current="page"') : ''}>${label}</a></li>`)}</ul>
    <div class="a-user"><p>${user.name}<br><span>${user.email}</span></p><a href="/admin/mon-compte">Mon mot de passe</a>
      <form method="post" action="/admin/deconnexion"><input type="hidden" name="_csrf" value="${csrf}"><button class="a-link" type="submit">Se déconnecter</button></form></div>
  </nav>
  <main class="a-main${wide ? ' a-wide' : ''}" id="contenu">
    ${flash ? html`<div class="a-flash a-flash-${flash.type || 'ok'}" role="status">${flash.html ? raw(flash.html) : flash.text}</div>` : ''}
    ${body}
  </main>
</div>` : html`<main class="a-login">${body}</main>`}
</body>
</html>`;
}

const csrfField = (csrf) => html`<input type="hidden" name="_csrf" value="${csrf}">`;

function field(name, label, value, opts = {}) {
  const id = opts.id || `f-${name.replace(/[^a-z0-9]/gi, '-')}`;
  const help = opts.help ? html`<p class="a-help" id="${id}-help">${opts.help}</p>` : '';
  const describedby = opts.help ? `${id}-help` : null;
  let input;
  if (opts.type === 'textarea') {
    input = html`<textarea id="${id}" name="${name}" rows="${opts.rows || 4}"${describedby ? raw(` aria-describedby="${describedby}"`) : ''}${opts.maxlength ? raw(` maxlength="${opts.maxlength}"`) : ''}${opts.required ? raw(' required') : ''} ${opts.counter ? raw(`data-counter="${opts.counter}"`) : ''}>${value || ''}</textarea>`;
  } else if (opts.type === 'rich') {
    input = html`<input id="${id}" type="hidden" name="${name}" value="${value || ''}"><trix-editor input="${id}" class="trix-content" aria-label="${String(label).replace(/<[^>]+>/g, '').trim()}"></trix-editor>`;
  } else if (opts.type === 'checkbox') {
    return html`<div class="a-field a-check"><label><input type="checkbox" name="${name}" value="1"${value ? raw(' checked') : ''}> ${label}</label>${help}</div>`;
  } else if (opts.type === 'select') {
    input = html`<select id="${id}" name="${name}">${opts.options.map(([val, lab]) => html`<option value="${val}"${String(val) === String(value) ? raw(' selected') : ''}>${lab}</option>`)}</select>`;
  } else {
    input = html`<input id="${id}" type="${opts.type || 'text'}" name="${name}" value="${value == null ? '' : value}"${describedby ? raw(` aria-describedby="${describedby}"`) : ''}${opts.required ? raw(' required') : ''}${opts.placeholder ? raw(` placeholder="${esc(opts.placeholder)}"`) : ''}${opts.list ? raw(` list="${opts.list}"`) : ''} ${opts.counter ? raw(`data-counter="${opts.counter}"`) : ''}>`;
  }
  return html`<div class="a-field"><label for="${id}">${label}</label>${input}${help}</div>`;
}

/** Sélecteur de photo : aperçu, envoi d'un nouveau fichier, choix dans la médiathèque, texte alternatif */
function imageField(name, label, value, library, opts = {}) {
  const m = value && value.id ? getMedia(value.id) : null;
  const preview = m ? `/media/${m.slug}-${m.widths[0]}.jpg` : '';
  return html`<fieldset class="a-field a-image" data-image-field>
  <legend>${label}</legend>
  <div class="a-image-row">
    <div class="a-image-preview">${m ? html`<img src="${preview}" alt="" data-preview>` : html`<span class="a-empty" data-preview-empty>Aucune photo</span><img alt="" data-preview hidden>`}</div>
    <div class="a-image-controls">
      <label class="a-btn a-btn-secondary a-file">Remplacer par une nouvelle photo<input type="file" name="${name}__file" accept="image/jpeg,image/png,image/webp" data-file></label>
      <details class="a-library"><summary>…ou choisir dans les photos du cabinet</summary>
        <div class="a-library-grid">
          ${library.map((x) => html`<label class="a-lib-item"><input type="radio" name="${name}__id" value="${x.id}"${m && m.id === x.id ? raw(' checked') : ''} data-lib data-src="/media/${x.slug}-${x.widths[0]}.jpg"><img src="/media/${x.slug}-${x.widths[0]}.jpg" alt="${x.alt || x.original_name || ''}" loading="lazy"></label>`)}
        </div>
      </details>
      <input type="hidden" name="${name}__current" value="${m ? m.id : ''}">
      ${field(`${name}__alt`, 'Description de la photo (pour les malvoyants et Google)', value?.alt || m?.alt || '', { id: `alt-${name}`.replace(/[^a-z0-9-]/gi, '-') })}
      ${opts.removable ? html`<label class="a-check-inline"><input type="checkbox" name="${name}__remove" value="1"> Retirer la photo</label>` : ''}
    </div>
  </div>
</fieldset>`;
}

function rowsField(name, label, rows, columns, help, opts = {}) {
  const list = rows && rows.length ? rows : [columns.map(() => '')];
  const long = opts.long || [];
  if (long.length) {
    // Présentation en fiches : une fiche par ligne, colonnes longues en zones de texte, ordre modifiable
    return html`<fieldset class="a-field a-rows a-rows-cards" data-rows="${name}">
  <legend>${label}</legend>
  ${help ? html`<p class="a-help">${help}</p>` : ''}
  <div class="a-rows-body" data-rows-body>
    ${list.map((r) => html`<div class="a-row-card" data-row>
      <div class="a-row-card-head"><span class="a-row-num"></span>
        <button type="button" class="a-icon-btn" data-row-up aria-label="Monter">↑</button>
        <button type="button" class="a-icon-btn" data-row-down aria-label="Descendre">↓</button>
        <button type="button" class="a-icon-btn" data-row-remove aria-label="Supprimer">×</button></div>
      ${columns.map((c, i) => html`<label class="a-row-field"><span>${c}</span>${long.includes(i)
        ? html`<textarea name="${name}__c${i}" rows="3">${r[i] || ''}</textarea>`
        : html`<input type="text" name="${name}__c${i}" value="${r[i] || ''}">`}</label>`)}
    </div>`)}
  </div>
  <button type="button" class="a-btn a-btn-secondary a-btn-small" data-row-add>+ Ajouter une ligne</button>
</fieldset>`;
  }
  return html`<fieldset class="a-field a-rows" data-rows="${name}" data-cols="${columns.length}">
  <legend>${label}</legend>
  ${help ? html`<p class="a-help">${help}</p>` : ''}
  <div class="a-rows-head" aria-hidden="true">${columns.map((c) => html`<span>${c}</span>`)}<span></span></div>
  <div class="a-rows-body" data-rows-body>
    ${list.map((r) => html`<div class="a-row" data-row>${columns.map((c, i) => html`<input type="text" name="${name}__c${i}" value="${r[i] || ''}" aria-label="${c}">`)}<button type="button" class="a-icon-btn" data-row-remove aria-label="Supprimer la ligne">×</button></div>`)}
  </div>
  <button type="button" class="a-btn a-btn-secondary a-btn-small" data-row-add>+ Ajouter une ligne</button>
</fieldset>`;
}

function statusBadge(s) {
  const map = { published: ['Publié', 'ok'], draft: ['Brouillon', 'draft'], unpublished: ['Retiré du site', 'off'], pending: ['Modifications non publiées', 'draft'], inactive: ['Désactivée', 'off'], official: ['Réponse officielle', 'gold'], internal: ['Bulle seulement', 'off'] };
  const [label, cls] = map[s] || [s, ''];
  return html`<span class="a-badge a-badge-${cls}">${label}</span>`;
}

function pageList(pending) {
  const groups = [
    ['Pages principales', ['accueil', 'cabinet', 'traitements', 'parcours', 'honoraires', 'contact']],
    ['Pages traitements', treatmentKeys],
    ['Rubriques', ['premiere', 'urgences', 'avantapres', 'videos', 'blog', 'faq']],
    ['Pages légales', ['mentions', 'confidentialite']],
  ];
  return groups.map(([title, keys]) => html`<section class="a-card"><h2>${title}</h2><ul class="a-list">
    ${keys.map((k) => html`<li><a href="/admin/pages/${k}"><span>${pages[k].title}</span>${pending[k] ? statusBadge('pending') : ''}</a><a class="a-small-link" href="${pages[k].path}" target="_blank" rel="noopener">voir ↗</a></li>`)}
  </ul></section>`);
}

function chatTester(csrf, { title = 'Tester la bulle Q', preview = true } = {}) {
  return html`<section class="a-card a-tester" data-chat-tester>
  <h2>${title}</h2>
  <p class="a-help">Discutez avec Q comme un patient : il garde le fil de la conversation. La réponse tient compte ${preview ? 'des brouillons en cours (non publiés)' : 'des réponses publiées'}.</p>
  <form data-chat-test-form>
    <div class="a-field"><label for="chat-test-q">Question</label><input id="chat-test-q" name="message" required maxlength="400" placeholder="Ex. : Combien coûte la première consultation ?"></div>
    <label class="a-check-inline"><input type="checkbox" name="preview" value="1"${preview ? raw(' checked') : ''}> Utiliser les brouillons</label>
    <button class="a-btn" type="submit">Tester</button>
    <button class="a-btn a-btn-ghost" type="button" data-chat-test-reset>Nouvelle conversation</button>
  </form>
  <div class="a-test-out" data-chat-test-out aria-live="polite"></div>
</section>`;
}

// ---------------------------------------------------------------- Graphiques (statistiques)
const fr = new Intl.NumberFormat('fr-FR');
const dayLabel = (d) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
function niceMax(v) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= v);
}
/** Histogramme d'une seule série par jour (une seule échelle, survol avec info-bulle, tableau des données). */
function barChart(series, { title, unit }) {
  const W = 960; const H = 220; const L = 38; const B = 26; const T = 10;
  const pw = W - L - 6; const ph = H - B - T;
  const n = series.length; const max = niceMax(Math.max(...series.map((x) => x.n), 0));
  const gap = n > 60 ? 1 : 2; const bw = Math.max(1, (pw - gap * (n - 1)) / n);
  const total = series.reduce((a, x) => a + x.n, 0);
  const bars = series.map((x, i) => {
    const h = (x.n / max) * ph; const xx = L + i * (bw + gap); const y = T + ph - h; const r = Math.min(4, bw / 2, h);
    const d = h <= 0 ? '' : `M${xx},${T + ph} V${y + r} Q${xx},${y} ${xx + r},${y} H${xx + bw - r} Q${xx + bw},${y} ${xx + bw},${y + r} V${T + ph} Z`;
    return `<g class="a-bar" data-tip="${dayLabel(x.day)} : ${fr.format(x.n)} ${unit}"><rect x="${xx - gap / 2}" y="${T}" width="${bw + gap}" height="${ph}" fill="transparent"/>${d ? `<path d="${d}"/>` : ''}</g>`;
  }).join('');
  const ticks = [0, max / 2, max].map((v) => `<line x1="${L}" x2="${W - 6}" y1="${T + ph - (v / max) * ph}" y2="${T + ph - (v / max) * ph}" class="${v === 0 ? 'a-axis' : 'a-grid'}"/><text x="${L - 6}" y="${T + ph - (v / max) * ph + 4}" text-anchor="end">${fr.format(v)}</text>`).join('');
  const idx = [0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i);
  const xl = idx.map((i) => `<text x="${L + i * (bw + gap) + bw / 2}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${dayLabel(series[i].day)}</text>`).join('');
  return html`<figure class="a-chart">
    <figcaption><strong>${title}</strong> <span class="a-dim">${fr.format(total)} sur la période</span></figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title} : ${fr.format(total)} ${unit} sur ${n} jours" data-chart>${raw(ticks + bars + xl)}</svg>
    <details class="a-chart-data"><summary>Voir les données</summary><table class="a-table"><thead><tr><th>Jour</th><th>${unit}</th></tr></thead><tbody>${series.map((x) => html`<tr><td>${dayLabel(x.day)}</td><td>${fr.format(x.n)}</td></tr>`)}</tbody></table></details>
  </figure>`;
}
/** Classement en barres horizontales (une seule couleur ; la valeur est toujours écrite). */
function rankList(rows, { empty = 'Pas encore de données.', limit = 8 } = {}) {
  const list = rows.filter((r) => r.n > 0).slice(0, limit);
  if (!list.length) return html`<p class="a-empty">${empty}</p>`;
  const max = Math.max(...list.map((r) => r.n));
  return html`<ul class="a-rank">${list.map((r) => html`<li data-tip="${r.label} : ${fr.format(r.n)}${r.extra ? ` · ${r.extra}` : ''}"><span class="a-rank-label">${r.label}</span><span class="a-rank-track"><span class="a-rank-bar" style="width:${Math.max(2, (r.n / max) * 100)}%"></span></span><span class="a-rank-val">${fr.format(r.n)}${r.extra ? html` <span class="a-dim">${r.extra}</span>` : ''}</span></li>`)}</ul>`;
}
function kpiTile(label, k, opts = {}) {
  const val = opts.value != null ? opts.value : fr.format(k.now);
  let delta = '';
  if (!opts.noDelta && k.prev > 0) {
    const pct = Math.round(((k.now - k.prev) / k.prev) * 100);
    delta = `${pct >= 0 ? '↑' : '↓'} ${Math.abs(pct)} % vs période précédente`;
  } else if (!opts.noDelta && k.now > 0) delta = 'Nouveau sur la période';
  return html`<div class="a-kpi"><p class="a-kpi-label">${label}</p><p class="a-kpi-val">${val}</p>${opts.sub ? html`<p class="a-kpi-sub">${opts.sub}</p>` : ''}${delta ? html`<p class="a-kpi-sub">${delta}</p>` : ''}</div>`;
}

module.exports = { barChart, rankList, kpiTile, adminLayout, csrfField, field, imageField, rowsField, statusBadge, pageList, chatTester };
