'use strict';
const config = require('../config');
const { html, raw, esc } = require('../html');
const { pages, treatmentKeys } = require('../content');
const { picture, mediaUrl } = require('../media');
const store = require('../store');
const { layout, rdvButton, icon, businessLd, socialLinks } = require('./layout');

const rich = (s, p) => raw(store.fill(s || '', p, 'html'));
/** Titre : un mot entre *astérisques* est mis en valeur (italique éditorial). */
/** Typographie française : espace insécable avant : ; ? ! » et après « */
const typo = (s) => String(s || '').replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const em = (s) => raw(esc(typo(s)).replace(/\*([^*]+)\*/g, '<em>$1</em>'));
const plainTitle = (s) => String(s || '').replace(/\*/g, '');
const lines = (s) => String(s || '').split('\n').map((l) => l.trim()).filter(Boolean);
const facts = (s) => lines(s).map((l) => { const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ['', l]; });
const img = (field, opts = {}) => (field && field.media ? picture(field.media, { alt: field.alt, ...opts }) : '');
const dateFr = (iso) => (iso ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(iso)) : '');

function base(ctx, key, c, extra = {}) {
  const page = pages[key];
  return {
    practice: ctx.practice,
    preview: ctx.preview,
    adminLink: `/admin/pages/${key}`,
    title: c.seo_title || page.seo.title,
    description: c.seo_description || page.seo.description,
    path: page.path,
    active: key,
    pageClass: `page-${key}`,
    ...extra,
  };
}

function crumbs(items) {
  return html`<nav class="crumbs wrap" aria-label="Fil d’Ariane"><ol>
    <li><a href="/">Accueil</a></li>
    ${items.map((it, i) => (i === items.length - 1 ? html`<li aria-current="page">${it.label}</li>` : html`<li><a href="${it.href}">${it.label}</a></li>`))}
  </ol></nav>`;
}
function crumbsLd(items) {
  const all = [{ label: 'Accueil', href: '/' }, ...items];
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: all.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.label, item: config.siteUrl + it.href })) };
}

function pageHead(c, opts = {}) {
  return html`<header class="page-head wrap${opts.image ? ' has-image' : ''}">
    <div class="page-head-text">
      ${c.hero_kicker ? html`<p class="kicker">${c.hero_kicker}</p>` : ''}
      <h1>${em(c.hero_title)}</h1>
      ${c.hero_lead ? html`<p class="lead">${c.hero_lead}</p>` : ''}
      ${opts.actions || ''}
    </div>
    ${opts.image ? html`<div class="page-head-media">${img(opts.image, { sizes: '(min-width: 900px) 40vw, 100vw', eager: true, className: 'cover', ratio: opts.ratio || '4/3' })}</div>` : ''}
  </header>`;
}

function ctaBand(p, title, text) {
  return html`<section class="cta-band">
    <div class="wrap cta-inner">
      <div><h2>${em(title)}</h2><p>${text}</p></div>
      <div class="cta-actions">${rdvButton(p, 'btn btn-primary btn-large')}<a class="btn btn-light" href="${store.telHref(p.phone)}">${icon.phone} ${p.phone}</a></div>
    </div>
  </section>`;
}

function videoBlock(v, opts = {}) {
  return html`<figure class="video${opts.compact ? ' video-compact' : ''}">
    <button type="button" class="yt" data-yt="${v.youtube_id}" aria-label="Lire la vidéo : ${v.title}">
      <img src="https://i.ytimg.com/vi/${v.youtube_id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">
      <span class="yt-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>
    </button>
    <figcaption>${v.title}<span class="muted"> · vidéo YouTube, chargée au clic</span></figcaption>
  </figure>`;
}

/** Vidéos tournées au cabinet (fichiers hébergés sur le site). */
function cabinetClips(key) {
  const list = require('../clips').filter((v) => v.pages.includes(key));
  if (!list.length) return '';
  return html`<section class="clips" aria-labelledby="clips-${key}">
    <h2 id="clips-${key}">Au cabinet, <em>en images</em></h2>
    <div class="clips-grid">${list.map((v) => html`<figure class="clip">
      <video controls playsinline muted preload="none" poster="/videos/${v.file}.jpg" width="1280" height="720"><source src="/videos/${v.file}.mp4" type="video/mp4"></video>
      <figcaption><strong>${v.title}</strong> ${v.text}</figcaption>
    </figure>`)}</div>
  </section>`;
}

function videoQuestions(list) {
  if (!list.length) return '';
  return html`<section class="video-questions">
    ${list.map((v) => html`<div class="vq">
      <div class="vq-text"><p class="kicker">En vidéo</p><h2>${v.question || v.title}</h2>${v.summary ? html`<p>${v.summary}</p>` : ''}</div>
      ${videoBlock(v)}
    </div>`)}
  </section>`;
}

function compare(cs, opts = {}) {
  return html`<figure class="compare" data-compare>
    <div class="compare-stage" style="--pos:50%">
      ${picture(cs.afterMedia, { sizes: opts.sizes || '(min-width: 900px) 50vw, 100vw', className: 'compare-img', alt: `${cs.title} — après traitement` })}
      <div class="compare-before" aria-hidden="false">${picture(cs.beforeMedia, { sizes: opts.sizes || '(min-width: 900px) 50vw, 100vw', className: 'compare-img', alt: `${cs.title} — avant traitement` })}</div>
      <span class="compare-tag compare-tag-before">Avant</span><span class="compare-tag compare-tag-after">Après</span>
      <span class="compare-handle" aria-hidden="true"></span>
      <input type="range" min="0" max="100" value="50" class="compare-range" aria-label="Comparer avant et après : ${cs.title}">
    </div>
    <figcaption><strong>${cs.title}</strong>${cs.text ? html` — ${cs.text}` : ''}</figcaption>
  </figure>`;
}

function hoursTable(p, cls = '') {
  const st = store.todayStatus(p);
  return html`<dl class="hours ${cls}">
    ${p.hours.map((h) => html`<div${h.day === st.day ? raw(' class="is-today"') : ''}><dt>${h.day}${h.day === st.day ? html` <span class="today-tag">aujourd’hui</span>` : ''}</dt><dd>${h.text}</dd></div>`)}
  </dl>${p.hoursNote ? html`<p class="hours-note">${p.hoursNote}</p>` : ''}`;
}

// ---------------------------------------------------------------- Accueil
const smileIcon = raw('<svg aria-hidden="true" viewBox="0 0 32 32" width="30" height="30"><circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="11.5" cy="13" r="1.6" fill="currentColor"/><circle cx="20.5" cy="13" r="1.6" fill="currentColor"/><path d="M10 19c1.6 2.4 3.6 3.6 6 3.6s4.4-1.2 6-3.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>');
const quoteIcon = raw('<svg aria-hidden="true" viewBox="0 0 48 40" width="40" height="34"><path d="M8 4h10v14c0 9-4 15-12 18l-2-4c5-2 7-6 7-10H8V4Zm22 0h10v14c0 9-4 15-12 18l-2-4c5-2 7-6 7-10h-3V4Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>');
const safeHref = (h, fallback = '/') => (/^\/(?!\/)/.test(h || '') ? h : fallback);
const bgUrl = (field, w = 1440) => (field && field.media ? mediaUrl(field.media, w, 'jpg') : '');

function home(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('accueil', ctx.preview);
  const cab = store.pageContent('cabinet', ctx.preview);
  const cs = store.cases(ctx.preview).slice(0, 3);
  const rows = (r) => (r || []).filter((x) => x[0]);
  const lead = raw(esc(typo(c.hero_lead)).replace(/(J[ée]r[ôo]me Wanono et Narcisa Telegat)/, '<strong>$1</strong>'));
  const docs = [
    { id: 'dr-wanono', photo: cab.wanono_photo, name: cab.wanono_name, role: cab.wanono_role, f: lines(cab.wanono_facts) },
    { id: 'dr-telegat', photo: cab.telegat_photo, name: cab.telegat_name, role: cab.telegat_role, f: lines(cab.telegat_facts) },
  ];
  const body = html`
<section class="w-hero" style="--hero-bg:url(${bgUrl(c.hero_background)})">
  <div class="wrap w-hero-grid">
    <div class="w-hero-text">
      <h1 class="w-hero-title">${em(c.hero_title)}</h1>
      <p class="w-hero-lead">${lead}</p>
      <div class="w-hero-actions">${rdvButton(p, 'btn-large')}<a class="w-link-cta" href="${pages.traitements.path}">Découvrir nos traitements</a></div>
      <dl class="w-stats">${rows(c.hero_stats).map(([n, u, l]) => html`<div><dt>${n}${u ? html`<span>${u}</span>` : ''}</dt><dd>${l}</dd></div>`)}</dl>
    </div>
    <div class="w-hero-media">
      ${img(c.hero_image, { sizes: '(min-width: 900px) 34vw, 100vw', eager: true, className: 'w-hero-img' })}
      ${c.hero_badge ? html`<span class="w-badge"><span class="w-badge-dot" aria-hidden="true"></span>${c.hero_badge}</span>` : ''}
      ${c.hero_card ? html`<p class="w-hero-card">${smileIcon}<span>${c.hero_card}</span></p>` : ''}
    </div>
  </div>
</section>

<section class="w-band" aria-label="Le cabinet en bref"><div class="wrap">
  <dl>${rows(c.band).map(([t, d]) => html`<div><dt>${t}</dt><dd>${d}</dd></div>`)}</dl>
</div></section>

<section class="w-section"><div class="wrap">
  <p class="w-kicker w-center">${c.sujets_kicker}</p>
  <h2 class="w-title w-center">${em(c.sujets_title)}</h2>
  <ul class="w-sujets">${rows(c.sujets).slice(0, 4).map((r, i) => html`<li><a class="w-sujet" href="${safeHref(r[2], pages.traitements.path)}">
    ${img(c[`sujet_image_${i + 1}`], { sizes: '(min-width: 900px) 22vw, 50vw', className: 'cover' })}
    <span class="w-sujet-text"><span class="w-sujet-title">${r[0]}</span><span class="w-sujet-sub">${r[1]}</span></span></a></li>`)}</ul>
</div></section>

<section class="w-section"><div class="wrap">
  <div class="w-split-head">
    <div><p class="w-kicker">${c.metier_kicker}</p><h2 class="w-title">${em(c.metier_title)}</h2></div>
    <div class="w-intro">${rich(c.metier_text, p)}</div>
  </div>
  <ul class="w-cards">${rows(c.metier_cards).slice(0, 3).map((r, i) => html`<li><a class="w-card" href="${safeHref(r[3], pages.traitements.path)}">
    ${img(c[`metier_image_${i + 1}`], { sizes: '(min-width: 900px) 30vw, 100vw', className: 'w-card-img' })}
    <span class="w-card-body"><span class="w-kicker">${r[0]}</span><span class="w-card-title">${r[1]}</span><span class="w-card-text">${r[2]}</span></span></a></li>`)}</ul>
</div></section>

<section class="w-section"><div class="wrap w-famille">
  <div class="w-famille-text"><p class="w-kicker">${c.famille_kicker}</p><h2 class="w-title">${em(c.famille_title)}</h2><p class="w-muted">${c.famille_text}</p></div>
  <div class="w-famille-media">
    <div class="w-f1">${img(c.famille_image_1, { sizes: '(min-width: 900px) 34vw, 70vw', className: 'cover' })}</div>
    <blockquote class="w-f-quote">${quoteIcon}<p>« ${c.famille_quote} »</p></blockquote>
    <div class="w-f2">${img(c.famille_image_2, { sizes: '(min-width: 900px) 18vw, 40vw', className: 'cover' })}</div>
  </div>
</div></section>

<section class="w-philo"><div class="wrap">
  <p class="w-kicker w-center">${c.philosophie_kicker}</p>
  <blockquote><p>« ${em(c.philosophie)} »</p><footer>Drs Wanono &amp; Telegat</footer></blockquote>
</div></section>

<section class="w-section w-pract"><div class="wrap">
  <div class="w-split-head">
    <div><p class="w-kicker">${c.praticiens_kicker}</p><h2 class="w-title">${em(c.praticiens_title)}</h2></div>
    <p class="w-muted">${c.praticiens_text}</p>
  </div>
  <div class="w-docs">${docs.map((d) => html`<a class="w-doc" href="${pages.cabinet.path}#${d.id}">
    <span class="w-doc-media">${img(d.photo, { sizes: '(min-width: 900px) 40vw, 100vw', className: 'cover' })}${d.f[0] ? html`<span class="w-doc-chip">${d.f[0]}</span>` : ''}</span>
    <span class="w-doc-body"><span class="w-doc-name">${d.name}</span><span class="w-doc-role">${d.role}</span>${d.f[1] ? html`<span class="w-doc-fact">${d.f[1]}</span>` : ''}</span></a>`)}</div>
</div></section>

<section class="w-section"><div class="wrap">
  <p class="w-kicker">${c.specialites_kicker}</p>
  <h2 class="w-title w-title-narrow">${em(c.specialites_title)}</h2>
  <ul class="w-cards">${rows(c.specialites).slice(0, 3).map((r, i) => html`<li><div class="w-card">
    ${img(c[`specialite_image_${i + 1}`], { sizes: '(min-width: 900px) 30vw, 100vw', className: 'w-card-img' })}
    <span class="w-card-body"><span class="w-card-title">${r[0]}</span><span class="w-card-text">${r[1]}</span>
    <a class="w-more" href="${safeHref(r[2], pages.traitements.path)}">En savoir plus<span class="sr-only"> : ${r[0]}</span></a></span></div></li>`)}</ul>
</div></section>

<section class="w-photoband" style="--band-bg:url(${bgUrl(c.cabinet_band_image)})"><div class="wrap">
  <h2>${em(c.cabinet_title)}</h2><p>${c.cabinet_text}</p>
  <a class="w-link-cta w-link-light" href="${pages.cabinet.path}">Découvrir le cabinet</a>
</div></section>

<section class="w-excellence"><div class="wrap">
  <p class="w-kicker">${c.excellence_kicker}</p>
  <h2>${em(c.excellence_title)}</h2>
  <p>${c.excellence_text}</p>
  ${rdvButton(p, 'btn-large')}
</div></section>

<section class="w-section w-parcours"><div class="wrap">
  <p class="w-kicker w-center">${c.parcours_kicker}</p>
  <h2 class="w-title w-center">${em(c.parcours_title)}</h2>
  <p class="w-muted w-center w-narrow">${c.parcours_lead}</p>
  ${journeySteps(ctx)}
  <p class="w-center"><a class="w-link-cta" href="${pages.parcours.path}">Le parcours en détail</a></p>
</div></section>

${cs.length ? html`<section class="w-section w-ba-section"><div class="wrap">
  <div class="w-split-head w-split-end">
    <div><p class="w-kicker">${c.avantapres_kicker}</p><h2 class="w-title">${em(c.avantapres_title)}</h2></div>
    <a class="w-link-cta" href="${pages.avantapres.path}">Voir tous les cas</a>
  </div>
  <ul class="w-ba">${cs.map((x) => html`<li><a href="${pages.avantapres.path}" class="w-ba-card">
    <span class="w-ba-half">${picture(x.beforeMedia, { sizes: '(min-width: 900px) 15vw, 45vw', className: 'cover', alt: `${x.title} — avant traitement` })}<span class="w-ba-tag">Avant</span></span>
    <span class="w-ba-half">${picture(x.afterMedia, { sizes: '(min-width: 900px) 15vw, 45vw', className: 'cover', alt: `${x.title} — après traitement` })}<span class="w-ba-tag">Après</span></span>
  </a><p>${x.title}</p></li>`)}</ul>
</div></section>` : ''}

${c.avis_quote ? html`<section class="w-section w-testimonial"><div class="wrap">
  <figure><span class="w-quote-mark">${quoteIcon}</span>
    <blockquote><p>« ${c.avis_quote} »</p></blockquote>
    <p class="w-stars" aria-label="5 étoiles sur 5">★★★★★</p>
    <figcaption>${c.avis_author}</figcaption></figure>
</div></section>` : ''}

<section class="w-section w-avis"><div class="wrap">
  <div class="w-split-head w-split-end">
    <div><p class="w-kicker">${c.avis_kicker}</p><h2 class="w-title">${em(c.avis_title)}</h2></div>
    <p class="w-rating"><span class="w-stars" aria-hidden="true">★★★★★</span> ${c.avis_note}</p>
  </div>
  <div class="w-reviews">
  ${c.avis_quote_2 ? html`<figure class="w-review"><blockquote><p>« ${c.avis_quote_2} »</p></blockquote><figcaption>${c.avis_author_2}</figcaption></figure>` : ''}
  ${rows(c.avis_list).filter((r) => r[0]).map(([q, a]) => html`<figure class="w-review"><blockquote><p>« ${q} »</p></blockquote>${a ? html`<figcaption>${a}</figcaption>` : ''}</figure>`)}
  </div>
</div></section>

<section class="w-cta"><div class="wrap"><div class="w-cta-box">
  <div class="w-cta-text"><p class="w-kicker">${c.contact_kicker}</p><h2>${em(c.contact_title)}</h2><p>${c.contact_text}</p></div>
  <div class="w-cta-actions">
    ${rdvButton(p, 'btn-large btn-block')}
    <a class="w-btn-outline" href="${store.telHref(p.phone)}">${icon.phone} ${p.phone}</a>
    <p class="w-cta-addr">${icon.pin}<span>${store.addressLine(p)}<br>${store.accessLine(p)}</span></p>
  </div>
</div></div></section>
`;
  const heroMedia = c.hero_image && c.hero_image.media;
  return layout({ ...base(ctx, 'accueil', c), body, image: heroMedia, ld: [businessLd(p, heroMedia ? mediaUrl(heroMedia) : null)] });
}

function journeySteps(ctx) {
  const pc = store.pageContent('parcours', ctx.preview);
  const fees = store.pageContent('honoraires', ctx.preview).fees || [];
  const price = (i) => (fees[i] ? fees[i][2] : '');
  return html`<ol class="steps">
    <li><span class="step-n">01</span><h3>${pc.step1_title}</h3><p class="step-meta">${pc.step1_meta}${price(0) ? html` · ${price(0)}` : ''}</p></li>
    <li><span class="step-n">02</span><h3>${pc.step2_title}</h3><p class="step-meta">${pc.step2_meta}${price(1) ? html` · ${price(1)}` : ''}</p></li>
    <li><span class="step-n">03</span><h3>${pc.step3_title}</h3><p class="step-meta">${pc.step3_meta}</p></li>
  </ol>`;
}

function visitSection(p, title, text) {
  return html`<section class="visit">
  <div class="wrap visit-grid">
    <div class="visit-main">
      <h2>${em(title)}</h2>
      <p>${text}</p>
      <div class="visit-actions">${rdvButton(p, 'btn btn-primary btn-large')}<a class="btn btn-light btn-large" href="${store.telHref(p.phone)}">${icon.phone} ${p.phone}</a></div>
    </div>
    <div class="visit-info">
      <h3>Adresse</h3>
      <p>${p.street}<br>${p.postalCode} ${p.city}<br><span class="muted">${store.accessLine(p)}</span></p>
      <p><a class="text-link" href="${pages.contact.path}">Plan d’accès ${icon.arrow}</a></p>
    </div>
    <div class="visit-hours">
      <h3>Horaires</h3>
      ${hoursTable(p, 'hours-light')}
    </div>
  </div>
</section>`;
}

// ---------------------------------------------------------------- Cabinet
function cabinet(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('cabinet', ctx.preview);
  const doctor = (id, name, role, f, bio, photo) => html`<article class="doctor-full" id="${id}">
    <div class="doctor-full-media">${img(photo, { sizes: '(min-width: 900px) 36vw, 100vw', className: 'cover', ratio: '4/5' })}</div>
    <div class="doctor-full-text">
      <h2>${name}</h2>
      <p class="doctor-role">${role}</p>
      <ul class="tick-list">${lines(f).map((l) => html`<li>${l}</li>`)}</ul>
      <div class="prose">${rich(bio, p)}</div>
    </div>
  </article>`;
  const gallery = [1, 2, 3, 4, 5, 6].map((i) => c[`gallery_${i}`]).filter((g) => g && g.media);
  const body = html`
${crumbs([{ label: pages.cabinet.title, href: pages.cabinet.path }])}
${pageHead(c, { image: c.hero_image, ratio: '7/6' })}
<section class="doctors-full wrap">
  ${doctor('dr-wanono', c.wanono_name, c.wanono_role, c.wanono_facts, c.wanono_bio, c.wanono_photo)}
  ${doctor('dr-telegat', c.telegat_name, c.telegat_role, c.telegat_facts, c.telegat_bio, c.telegat_photo)}
</section>
<section class="plateau wrap">
  <div class="plateau-text"><h2>${em(c.plateau_title)}</h2><div class="prose">${rich(c.plateau_text, p)}</div></div>
  <div class="gallery">${gallery.map((g, i) => html`<div class="g g${i + 1}">${img(g, { sizes: '(min-width: 900px) 30vw, 50vw', className: 'cover' })}</div>`)}</div>
</section>
${ctaBand(p, 'Rencontrer *l’équipe*', 'Première consultation de 15 à 20 minutes, pour faire le point sur votre demande.')}`;
  return layout({ ...base(ctx, 'cabinet', c), body, image: c.hero_image && c.hero_image.media, ld: [crumbsLd([{ label: pages.cabinet.title, href: pages.cabinet.path }])] });
}

// ---------------------------------------------------------------- Traitements (vue d'ensemble)
function traitements(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('traitements', ctx.preview);
  const vids = store.videos('traitements');
  const body = html`
${crumbs([{ label: 'Traitements', href: pages.traitements.path }])}
${pageHead(c)}
<section class="wrap w-treat-section">
  <ul class="w-treat">${(c.cards || []).filter((r) => r[0]).map((r, i) => html`<li class="w-treat-card">
    ${img(c[`card_image_${i + 1}`], { sizes: '(min-width: 900px) 30vw, 100vw', className: 'w-card-img' })}
    <div class="w-treat-body">
      <h2 class="w-card-title">${r[4] && /^\/(?!\/)/.test(r[4]) ? html`<a href="${r[4]}">${r[0]}</a>` : r[0]}</h2>
      <p class="w-card-text">${r[1]}</p>
      <ul class="w-treat-points">${String(r[2] || '').split(';').map((x) => x.trim()).filter(Boolean).map((x) => html`<li>${x}</li>`)}</ul>
      <p class="w-treat-foot"><span>Durée : ${r[3]}</span><a href="${p.doctolibUrl}" target="_blank" rel="noopener" data-rdv>Devis<span class="sr-only"> : prendre rendez-vous sur Doctolib (nouvel onglet)</span></a></p>
    </div>
  </li>`)}</ul>
</section>
<section class="wrap">
  <h2 class="section-title">Les techniques en un coup d’œil</h2>
  <div class="table-wrap">
    <table class="compare-table">
      <thead><tr><th scope="col">Technique</th><th scope="col">Pour qui</th><th scope="col">Durée indicative</th><th scope="col">En bref</th></tr></thead>
      <tbody>${(c.options || []).map((r) => html`<tr><th scope="row">${r[0]}</th><td data-label="Pour qui">${r[1]}</td><td data-label="Durée">${r[2]}</td><td data-label="En bref">${r[3]}</td></tr>`)}</tbody>
    </table>
  </div>
  <p class="small muted">Durées données à titre indicatif : elles dépendent de chaque situation et sont précisées lors du bilan.</p>
</section>
<section class="wrap situations">
  <h2 class="section-title">Situations particulières</h2>
  <ul class="situation-list">
    ${treatmentKeys.map((k) => { const t = store.pageContent(k, ctx.preview); return html`<li><a href="${pages[k].path}"><span class="situation-title">${pages[k].nav}</span><span class="situation-lead">${t.lead}</span>${icon.arrow}</a></li>`; })}
  </ul>
</section>
<section class="split wrap">
  <div class="split-media">${img(c.adulte_image, { sizes: '(min-width: 900px) 42vw, 100vw', className: 'cover', ratio: '4/3' })}</div>
  <div class="split-text"><h2>${em(c.adulte_title)}</h2><div class="prose">${rich(c.adulte_text, p)}</div><a class="text-link" href="${pages.avantapres.path}">Voir des cas avant / après ${icon.arrow}</a></div>
</section>
<div class="wrap">${videoQuestions(vids)}</div>
${ctaBand(p, c.cta_title, c.cta_text)}`;
  return layout({ ...base(ctx, 'traitements', c), body, ld: [crumbsLd([{ label: 'Traitements', href: pages.traitements.path }])] });
}

// ---------------------------------------------------------------- Page traitement
function treatment(ctx, key) {
  const p = ctx.practice;
  const c = store.pageContent(key, ctx.preview);
  const vids = store.videos(key);
  const others = treatmentKeys.filter((k) => k !== key);
  const trail = [{ label: 'Traitements', href: pages.traitements.path }, { label: pages[key].nav, href: pages[key].path }];
  const body = html`
${crumbs(trail)}
<header class="page-head wrap has-image">
  <div class="page-head-text"><p class="kicker">Traitements</p><h1>${em(c.title)}</h1><p class="lead">${c.lead}</p></div>
  <div class="page-head-media">${img(c.image, { sizes: '(min-width: 900px) 40vw, 100vw', eager: true, className: 'cover', ratio: '4/3' })}</div>
</header>
<div class="wrap article-grid">
  <article class="prose prose-long">${rich(c.body, p)}</article>
  <aside class="aside">
    <div class="aside-box">
      <h2>En bref</h2>
      <dl class="facts-list">${facts(c.facts).map(([k, v]) => html`<div>${k ? html`<dt>${k}</dt>` : ''}<dd>${v}</dd></div>`)}</dl>
      ${rdvButton(p, 'btn btn-primary btn-block')}
      <a class="btn btn-ghost btn-block" href="${store.telHref(p.phone)}">${icon.phone} ${p.phone}</a>
    </div>
    <nav class="aside-nav" aria-label="Autres traitements"><h2>Autres traitements</h2><ul>${others.map((k) => html`<li><a href="${pages[k].path}">${pages[k].nav}</a></li>`)}</ul></nav>
  </aside>
</div>
${key === 'extractions' ? html`<figure class="wrap schema">
  <picture><source srcset="/img/schema-bascule-premolaires.webp" type="image/webp"><img src="/img/schema-bascule-premolaires.jpg" alt="Schéma : avec des aligneurs seuls, la dent bascule dans l’espace d’extraction ; un contrôle radiculaire garde les racines parallèles" width="1600" height="873" loading="lazy"></picture>
  <figcaption>Pourquoi les gouttières seules ne suffisent pas après une extraction : la dent bascule au lieu de se déplacer en bloc.</figcaption>
</figure>` : ''}
<div class="wrap">${cabinetClips(key)}</div>
<div class="wrap">${videoQuestions(vids)}</div>
${ctaBand(p, 'Et si c’était votre *prochain sourire* ?', 'Lors du bilan, nous simulons le résultat en 3D avant tout engagement.')}`;
  return layout({ ...base(ctx, key, c), body, image: c.image && c.image.media, ld: [crumbsLd(trail), {
    '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: plainTitle(c.title), description: c.seo_description, url: config.siteUrl + pages[key].path,
    about: { '@type': 'MedicalProcedure', name: pages[key].title }, publisher: { '@id': `${config.siteUrl}/#cabinet` }, inLanguage: 'fr-FR',
  }] });
}

// ---------------------------------------------------------------- Parcours
function parcours(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('parcours', ctx.preview);
  const fees = store.pageContent('honoraires', ctx.preview).fees || [];
  const vids = store.videos('parcours');
  const step = (n, extra) => html`<li class="tstep">
    <div class="tstep-n" aria-hidden="true">0${n}</div>
    <div class="tstep-body">
      <p class="kicker">Étape ${n} · ${c[`step${n}_meta`]}</p>
      <h2>${c[`step${n}_title`]}</h2>
      <div class="prose">${rich(c[`step${n}_text`], p)}</div>
      ${extra || ''}
    </div>
  </li>`;
  const body = html`
${crumbs([{ label: 'Parcours de soins', href: pages.parcours.path }])}
${pageHead(c, { actions: html`<div class="hero-actions">${rdvButton(p, 'btn btn-primary btn-large')}</div>` })}
<section class="wrap prepare">
  <div class="prepare-box">
    <h2>${c.prepare_title}</h2>
    <div class="prose">${rich(c.prepare_text, p)}</div>
    <a class="text-link" href="${pages.premiere.path}">La check-list complète à imprimer ${icon.arrow}</a>
  </div>
  <div class="prepare-fees">
    <dl>${fees.slice(0, 2).map((f) => html`<div><dt>${f[0]}</dt><dd>${f[2]}</dd></div>`)}</dl>
    <p class="prepare-more"><a class="text-link" href="${pages.honoraires.path}">Tous les honoraires ${icon.arrow}</a></p>
  </div>
</section>
<ol class="wrap timeline">
  ${step(1)}
  ${step(2, vids.length ? html`<div class="inline-video"><p class="inline-video-q">${vids[0].question}</p>${videoBlock(vids[0], { compact: true })}</div>` : '')}
  ${step(3)}
</ol>
<div class="wrap">${cabinetClips('parcours')}</div>
${ctaBand(p, c.cta_title, c.cta_text)}`;
  return layout({ ...base(ctx, 'parcours', c), body, ld: [crumbsLd([{ label: 'Parcours de soins', href: pages.parcours.path }])] });
}

// ---------------------------------------------------------------- Honoraires
function honoraires(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('honoraires', ctx.preview);
  const body = html`
${crumbs([{ label: 'Honoraires', href: pages.honoraires.path }])}
${pageHead(c)}
<section class="wrap fees-layout">
  <dl class="fees">
    ${(c.fees || []).map((f) => html`<div class="fee"><dt><span class="fee-label">${f[0]}</span><span class="fee-detail">${f[1]}</span></dt><dd>${f[2]}</dd></div>`)}
  </dl>
  <aside class="fees-aside">
    <h2>${c.remboursement_title}</h2>
    <div class="prose">${rich(c.remboursement_text, p)}</div>
    <a class="text-link" href="${pages.faq.path}">Questions fréquentes ${icon.arrow}</a>
  </aside>
</section>
${ctaBand(p, 'Un devis *personnalisé*', 'Le devis détaillé vous est remis lors de la présentation du plan de traitement.')}`;
  return layout({ ...base(ctx, 'honoraires', c), body, ld: [crumbsLd([{ label: 'Honoraires', href: pages.honoraires.path }])] });
}

// ---------------------------------------------------------------- Avant / après
function avantApres(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('avantapres', ctx.preview);
  const list = store.cases(ctx.preview);
  const body = html`
${crumbs([{ label: 'Traitements', href: pages.traitements.path }, { label: 'Avant / après', href: pages.avantapres.path }])}
${pageHead(c)}
<section class="wrap cases">
  ${list.length ? list.map((cs) => compare(cs, { sizes: '(min-width: 900px) 46vw, 100vw' })) : html`<p>Les cas seront publiés prochainement.</p>`}
</section>
<p class="wrap small muted">Chaque traitement est unique : les résultats présentés ne constituent pas une garantie de résultat.</p>
${ctaBand(p, 'Et si c’était votre *prochain sourire* ?', 'Lors du bilan, nous simulons le résultat en 3D avant tout engagement.')}`;
  return layout({ ...base(ctx, 'avantapres', c), body });
}

// ---------------------------------------------------------------- Vidéos
function videosPage(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('videos', ctx.preview);
  const list = store.videos();
  const placeLabel = (k) => (pages[k] && k !== 'videos' ? pages[k] : null);
  const body = html`
${crumbs([{ label: 'Vidéos & conseils', href: pages.videos.path }])}
${pageHead(c, { actions: html`<a class="text-link" href="${p.youtubeUrl}" target="_blank" rel="noopener">La chaîne YouTube du Dr Wanono ${icon.external}</a>` })}
<section class="wrap video-list">
  ${list.map((v) => html`<article class="vq">
    <div class="vq-text">
      <h2>${v.question || v.title}</h2>
      ${v.summary ? html`<p>${v.summary}</p>` : ''}
      ${placeLabel(v.placement) ? html`<a class="text-link" href="${placeLabel(v.placement).path}">${placeLabel(v.placement).title} ${icon.arrow}</a>` : ''}
    </div>
    ${videoBlock(v)}
  </article>`)}
</section>
<div class="wrap">${cabinetClips('videos')}</div>
${ctaBand(p, 'Une question sur *votre traitement* ?', 'Les vidéos ne remplacent pas une consultation : parlons-en au cabinet.')}`;
  return layout({ ...base(ctx, 'videos', c), body });
}

// ---------------------------------------------------------------- Blog
function blogIndex(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('blog', ctx.preview);
  const posts = store.publishedPosts();
  const [first, ...rest] = posts;
  const body = html`
${crumbs([{ label: 'Blog', href: pages.blog.path }])}
${pageHead(c)}
<section class="wrap blog-list">
  ${first ? html`<a class="post-featured" href="/blog/${first.slug}">
    ${first.coverMedia ? picture(first.coverMedia, { sizes: '(min-width: 900px) 55vw, 100vw', className: 'cover', ratio: '3/2', alt: first.cover.alt }) : ''}
    <span class="post-featured-text"><time datetime="${first.published_at}">${dateFr(first.published_at)}</time><span class="post-title">${typo(first.title)}</span><span>${first.excerpt}</span><span class="text-link">Lire l’article ${icon.arrow}</span></span>
  </a>` : html`<p>Les premiers articles arrivent bientôt.</p>`}
  ${rest.length ? html`<ul class="post-rows">${rest.map((x) => html`<li><a href="/blog/${x.slug}"><time datetime="${x.published_at}">${dateFr(x.published_at)}</time><span class="post-title">${x.title}</span><span class="post-excerpt">${x.excerpt}</span></a></li>`)}</ul>` : ''}
</section>`;
  return layout({ ...base(ctx, 'blog', c), body });
}

function blogPost(ctx, post) {
  const p = ctx.practice;
  const path = `/blog/${post.slug}`;
  const body = html`
${crumbs([{ label: 'Blog', href: '/blog' }, { label: post.title, href: path }])}
<article class="post wrap">
  <header class="post-head">
    <time datetime="${post.published_at || ''}">${post.published_at ? dateFr(post.published_at) : 'Brouillon'}</time>
    <h1>${typo(post.title)}</h1>
    ${post.excerpt ? html`<p class="lead">${post.excerpt}</p>` : ''}
  </header>
  ${post.coverMedia ? html`<div class="post-cover">${picture(post.coverMedia, { sizes: '(min-width: 1100px) 1000px, 100vw', eager: true, className: 'cover', ratio: '16/9', alt: post.cover.alt })}</div>` : ''}
  <div class="prose prose-long post-body">${rich(post.body, p)}</div>
  <p class="post-back"><a class="text-link" href="/blog">Tous les articles ${icon.arrow}</a></p>
</article>
${ctaBand(p, 'Une *question* ?', 'Prenez rendez-vous pour en parler avec votre orthodontiste.')}`;
  return layout({
    practice: p, preview: ctx.preview, adminLink: `/admin/blog/${post.id}`,
    title: post.seo_title || `${post.title} | Orthodontie Montmorency`,
    description: post.seo_description || post.excerpt || '',
    path, active: 'blog', pageClass: 'page-post', ogType: 'article', image: post.coverMedia, body,
    ld: [crumbsLd([{ label: 'Blog', href: '/blog' }, { label: post.title, href: path }]), {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt,
      datePublished: post.published_at, dateModified: post.updated_at || post.published_at, inLanguage: 'fr-FR',
      image: post.coverMedia ? config.siteUrl + mediaUrl(post.coverMedia) : undefined,
      author: { '@type': 'Organization', name: p.name }, publisher: { '@id': `${config.siteUrl}/#cabinet` }, mainEntityOfPage: config.siteUrl + path,
    }],
  });
}

// ---------------------------------------------------------------- Préparer ma première consultation
function premiere(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('premiere', ctx.preview);
  const fees = (store.pageContent('honoraires', ctx.preview).fees || []).slice(0, 2);
  const st = store.todayStatus(p);
  const trail = [{ label: pages.parcours.title, href: pages.parcours.path }, { label: pages.premiere.title, href: pages.premiere.path }];
  const check = (text, extra) => html`<li><label class="chk"><input type="checkbox"><span class="chk-box" aria-hidden="true"></span><span><span class="chk-text">${text}</span>${extra ? html`<span class="chk-why">${extra}</span>` : ''}</span></label></li>`;
  const body = html`
${crumbs(trail)}
<div class="print-only print-head">
  <p><strong>${p.name}</strong> — ${store.addressLine(p)} — ${p.phone}</p>
  <p>${store.accessLine(p)}</p>
</div>
${pageHead(c, { actions: html`<div class="hero-actions no-print">${rdvButton(p, 'btn btn-primary btn-large')}<button type="button" class="btn btn-ghost btn-large" data-print>${c.print_button}</button></div>` })}
<div class="wrap prep-grid">
  <div class="prep-main">
    <section class="prep-block">
      <h2>${em(c.bring_title)}</h2>
      <ul class="chk-list">${(c.bring_items || []).filter((r) => r[0]).map((r) => check(r[0], r[1]))}</ul>
    </section>
    <section class="prep-block prep-two">
      <div><h2>${em(c.who_title)}</h2><div class="prose">${rich(c.who_text, p)}</div></div>
      <div><h2>${em(c.during_title)}</h2><div class="prose">${rich(c.during_text, p)}</div></div>
    </section>
    <section class="prep-block">
      <h2>${em(c.questions_title)}</h2>
      <ul class="chk-list chk-questions">${(c.questions_items || []).filter((r) => r[0]).map((r) => check(r[0]))}</ul>
    </section>
    <section class="prep-block prep-two">
      <div><h2>${em(c.cost_title)}</h2><div class="prose">${rich(c.cost_text, p)}</div></div>
      <div><h2>${em(c.after_title)}</h2><div class="prose">${rich(c.after_text, p)}</div><a class="text-link no-print" href="${pages.parcours.path}">Le parcours de soins en détail ${icon.arrow}</a></div>
    </section>
  </div>
  <aside class="prep-aside">
    <div class="prep-card">
      <p class="prep-card-label">Votre rendez-vous</p>
      <dl class="prep-fees">${fees.map((f) => html`<div><dt>${f[0]}</dt><dd>${f[2]}</dd></div>`)}</dl>
      <p class="prep-addr">${icon.pin} <span>${p.street}, ${p.postalCode} ${p.city}<br><span class="muted">${store.accessLine(p)}</span></span></p>
      <p class="prep-today"><span class="status-dot${st.open ? ' is-open' : ''}" aria-hidden="true"></span>${st.day} : ${st.text}</p>
      <div class="no-print prep-actions">${rdvButton(p, 'btn btn-primary btn-block')}<a class="btn btn-ghost btn-block" href="${store.telHref(p.phone)}">${icon.phone} ${p.phone}</a></div>
      <a class="text-link no-print" href="${pages.contact.path}">Plan d’accès et horaires ${icon.arrow}</a>
    </div>
  </aside>
</div>
${ctaBand(p, c.cta_title, c.cta_text)}`;
  return layout({ ...base(ctx, 'premiere', c), body, ld: [crumbsLd(trail), {
    '@context': 'https://schema.org', '@type': 'HowTo', name: plainTitle(c.hero_title), description: c.hero_lead, inLanguage: 'fr-FR',
    supply: (c.bring_items || []).filter((r) => r[0]).map((r) => ({ '@type': 'HowToSupply', name: r[0] })),
    step: [{ '@type': 'HowToStep', name: plainTitle(c.bring_title), text: (c.bring_items || []).map((r) => r[0]).join(', ') },
      { '@type': 'HowToStep', name: plainTitle(c.during_title), text: store.plain(c.during_text) },
      { '@type': 'HowToStep', name: plainTitle(c.after_title), text: store.plain(c.after_text) }],
  }] });
}

// ---------------------------------------------------------------- Urgences & conseils
const LEVEL_CLS = { urgent: 'lvl-urgent', call: 'lvl-call', wait: 'lvl-wait' };
function levelOf(text) {
  const t = String(text || '').trim().toLowerCase();
  if (t.startsWith('urgence')) return 'urgent';
  if (t.startsWith('appelez') || t.includes('appelez le cabinet rapidement')) return 'call';
  return 'wait';
}
const applianceKey = (a) => String(a || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '') || 'tous';

function urgences(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('urgences', ctx.preview);
  const rows = (c.situations || []).filter((r) => r[0]);
  const LEVELS = { urgent: { label: c.label_urgent, cls: LEVEL_CLS.urgent }, call: { label: c.label_call, cls: LEVEL_CLS.call }, wait: { label: c.label_wait, cls: LEVEL_CLS.wait } };
  const appliances = [...new Set(rows.map((r) => r[1]).filter((a) => a && applianceKey(a) !== 'tous'))];
  const vids = store.videos('urgences');
  const trail = [{ label: pages.urgences.title, href: pages.urgences.path }];
  const body = html`
${crumbs(trail)}
<header class="page-head wrap urg-head">
  <div class="page-head-text">
    <p class="kicker">${c.hero_kicker}</p>
    <h1>${em(c.hero_title)}</h1>
    <p class="lead">${c.hero_lead}</p>
    <div class="hero-actions"><a class="btn btn-primary btn-large" href="${store.telHref(p.phone)}">${icon.phone} ${c.call_button} ${p.phone}</a></div>
  </div>
  <aside class="urg-alert" aria-labelledby="urg-alert-title">
    <p class="urg-alert-tag">!</p>
    <h2 id="urg-alert-title">${c.alert_title}</h2>
    <div class="prose">${rich(c.alert_text, p)}</div>
  </aside>
</header>

<section class="wrap urg-list" aria-labelledby="urg-list-title">
  <div class="urg-toolbar">
    <h2 id="urg-list-title" class="section-title">${em(c.list_title)}</h2>
    <div class="urg-filters" role="group" aria-label="Filtrer par appareil" data-urg-filters>
      <button type="button" aria-pressed="true" data-urg-filter="">${c.filter_all}</button>
      ${appliances.map((a) => html`<button type="button" aria-pressed="false" data-urg-filter="${applianceKey(a)}">${a}</button>`)}
    </div>
    <ul class="urg-legend" aria-label="Légende">
      ${Object.values(LEVELS).map((l) => html`<li><span class="lvl-dot ${l.cls}" aria-hidden="true"></span>${l.label}</li>`)}
    </ul>
  </div>
  <div class="urg-items">
    ${rows.map((r, i) => { const lv = LEVELS[levelOf(r[3])]; return html`<details class="urg-item" id="incident-${i + 1}" data-urg-appliance="${applianceKey(r[1])}"${levelOf(r[3]) === 'urgent' ? raw(' open') : ''}>
      <summary><span class="lvl-dot ${lv.cls}" aria-hidden="true"></span><span class="urg-title">${r[0]}</span><span class="urg-tags"><span class="urg-tag">${r[1] || 'Tous'}</span><span class="urg-level ${lv.cls}">${lv.label}</span></span></summary>
      <div class="urg-body">
        <div><h3>${c.col_wait}</h3><p>${r[2]}</p></div>
        <div><h3>${c.col_call}</h3><p>${r[3]}</p>${levelOf(r[3]) !== 'wait' ? html`<a class="text-link" href="${store.telHref(p.phone)}">${icon.phone} ${p.phone}</a>` : ''}</div>
      </div>
    </details>`; })}
  </div>
</section>

<section class="wrap urg-tips">
  <div class="urg-kit"><h2>${em(c.kit_title)}</h2><div class="prose">${rich(c.kit_text, p)}</div></div>
  <div class="urg-prev"><h2>${em(c.prevention_title)}</h2><div class="prose">${rich(c.prevention_text, p)}</div></div>
</section>

<div class="wrap">${videoQuestions(vids)}</div>
${ctaBand(p, c.cta_title, c.cta_text)}`;
  return layout({ ...base(ctx, 'urgences', c), body, ld: [crumbsLd(trail), {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: rows.map((r) => ({ '@type': 'Question', name: `${r[0]} : que faire ?`, acceptedAnswer: { '@type': 'Answer', text: `${r[2]} ${r[3]}` } })),
  }] });
}

// ---------------------------------------------------------------- FAQ
function faqPage(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('faq', ctx.preview);
  const list = store.faqList({ preview: ctx.preview, publicOnly: true });
  const cats = [...new Set(list.map((f) => f.category))];
  const body = html`
${crumbs([{ label: 'Questions fréquentes', href: pages.faq.path }])}
${pageHead(c)}
<div class="wrap faq-layout">
  <nav class="faq-nav" aria-label="Thèmes"><ul>${cats.map((cat, i) => html`<li><a href="#theme-${i + 1}">${cat}</a></li>`)}</ul></nav>
  <div class="faq-groups">
    ${cats.map((cat, i) => html`<section id="theme-${i + 1}" class="faq-group"><h2>${cat}</h2>
      ${list.filter((f) => f.category === cat).map((f) => html`<details class="faq-item" id="q${f.id}"><summary>${f.question}</summary><div class="faq-answer"><p>${raw(store.fill(esc(f.answer).replace(/\n/g, '<br>'), p, 'html'))}</p></div></details>`)}
    </section>`)}
  </div>
</div>
${ctaBand(p, 'Vous ne trouvez pas *votre réponse* ?', 'Appelez le secrétariat ou posez votre question pratique à l’assistant Q.')}`;
  return layout({ ...base(ctx, 'faq', c), body, ld: [{
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: list.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: store.fill(f.answer, p, 'text') } })),
  }] });
}

// ---------------------------------------------------------------- Contact
function contact(ctx) {
  const p = ctx.practice;
  const c = store.pageContent('contact', ctx.preview);
  const q = encodeURIComponent(store.addressLine(p));
  const body = html`
${crumbs([{ label: 'Accès & contact', href: pages.contact.path }])}
${pageHead(c, { actions: html`<div class="hero-actions">${rdvButton(p, 'btn btn-primary btn-large')}<a class="btn btn-ghost btn-large" href="${store.telHref(p.phone)}">${icon.phone} ${p.phone}</a></div>` })}
<section class="wrap contact-grid">
  <div class="contact-block">
    <h2>Adresse</h2>
    <p class="contact-address">${p.street}<br>${p.postalCode} ${p.city}</p>
    <p class="access-note">${store.accessLine(p)}</p>
    <ul class="map-links">
      <li><a class="btn btn-ghost" href="${p.mapsUrl}" target="_blank" rel="noopener">Google Maps ${icon.external}</a></li>
      <li><a class="btn btn-ghost" href="https://waze.com/ul?ll=${p.lat},${p.lng}&navigate=yes" target="_blank" rel="noopener">Waze ${icon.external}</a></li>
      <li><a class="btn btn-ghost" href="https://maps.apple.com/?q=${q}&ll=${p.lat},${p.lng}" target="_blank" rel="noopener">Plans (Apple) ${icon.external}</a></li>
    </ul>
    <h2>Téléphone & e-mail</h2>
    <p><a class="big-link" href="${store.telHref(p.phone)}">${p.phone}</a><br><a href="mailto:${p.email}">${p.email}</a></p>
    <p class="small muted">Merci de ne pas transmettre d’informations médicales par e-mail : parlons-en au téléphone ou en consultation.</p>
    ${p.instagramUrl || p.facebookUrl ? html`<h2>Suivez le cabinet</h2>${socialLinks(p, 'social social-contact')}` : ''}
  </div>
  <div class="contact-block">
    <h2>Horaires</h2>
    ${hoursTable(p)}
  </div>
  <div class="contact-media">${img(c.image, { sizes: '(min-width: 900px) 30vw, 100vw', className: 'cover', ratio: '1/1' })}</div>
</section>`;
  return layout({ ...base(ctx, 'contact', c), body, ld: [businessLd(p), crumbsLd([{ label: 'Accès & contact', href: pages.contact.path }])] });
}

function simple(ctx, key) {
  const c = store.pageContent(key, ctx.preview);
  const body = html`${crumbs([{ label: pages[key].title, href: pages[key].path }])}
<header class="page-head wrap"><div class="page-head-text"><h1>${pages[key].title}</h1></div></header>
<div class="wrap"><div class="prose prose-long">${rich(c.body, ctx.practice)}</div></div>`;
  return layout({ ...base(ctx, key, c), body });
}

function notFound(ctx) {
  const body = html`<header class="page-head wrap"><div class="page-head-text"><p class="kicker">Erreur 404</p><h1>Cette page n’existe pas (ou plus).</h1><p class="lead">Le site du cabinet a été renouvelé : certaines adresses ont changé.</p>
  <div class="hero-actions"><a class="btn btn-primary" href="/">Retour à l’accueil</a><a class="btn btn-ghost" href="${pages.traitements.path}">Les traitements</a><a class="btn btn-ghost" href="${pages.contact.path}">Accès & contact</a></div></div></header>`;
  return layout({ practice: ctx.practice, title: 'Page introuvable | Orthodontie Montmorency', description: '', path: '/404', body, noindex: true });
}

// ---------------------------------------------------------------- Pages « Orthodontiste à <ville> »
const checkIcon = raw('<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="m5 12.5 4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>');
function villePage(ctx, v) {
  const p = ctx.practice;
  const cab = store.pageContent('cabinet', ctx.preview);
  const tr = store.pageContent('traitements', ctx.preview);
  const path = `/${v.slug}`;
  const city = v.city || '';
  const title = plainTitle(v.title || `Orthodontiste à ${city}`);
  const trail = [{ label: title, href: path }];
  const docs = {
    wanono: { name: cab.wanono_name, role: cab.wanono_role, photo: cab.wanono_photo, facts: lines(cab.wanono_facts), anchor: 'dr-wanono' },
    telegat: { name: cab.telegat_name, role: cab.telegat_role, photo: cab.telegat_photo, facts: lines(cab.telegat_facts), anchor: 'dr-telegat' },
  };
  const author = docs[v.author] || docs.wanono;
  const pov = docs[v.pov_author] || author;
  const fillText = (t) => store.fill(String(t || ''), p, 'text');
  const href = (u) => { const x = fillText(u).trim(); return /^https?:\/\//.test(x) || x.startsWith('/') ? x : ''; };
  const rows = (r) => (r || []).filter((x) => x && x[0]);
  const faq = rows(v.faq);
  const quiz = rows(v.quiz).slice(0, 5);
  const cards = rows(tr.cards);
  const profile = href(v.doctolib_profile);
  const updated = v.updated_at || v.published_at;
  const body = html`
${crumbs(trail)}
<header class="page-head wrap ville-head${v.photoMedia ? ' has-image' : ''}">
  <div class="page-head-text">
    <p class="kicker">Orthodontie exclusive · ${p.city}</p>
    <h1>${em(v.title || `Orthodontiste à ${city}`)}</h1>
    <div class="hero-actions">${rdvButton(p, 'btn-large')}<a class="w-btn-outline w-btn-outline-dark" href="${store.telHref(p.phone)}">${icon.phone} ${p.phone}</a></div>
  </div>
  ${v.photoMedia ? html`<div class="page-head-media">${picture(v.photoMedia, { sizes: '(min-width: 900px) 40vw, 100vw', eager: true, className: 'cover', ratio: '4/3', alt: v.photo.alt })}</div>` : ''}
</header>

<div class="wrap ville-layout">
  <article class="ville-main">
    ${v.tldr ? html`<section class="ville-tldr" aria-labelledby="tldr-t"><h2 id="tldr-t">L’essentiel en 30 secondes</h2>
      <ul>${lines(v.tldr).map((l) => html`<li>${checkIcon}<span>${typo(l)}</span></li>`)}</ul></section>` : ''}

    <div class="prose ville-intro">${rich(v.intro, p)}</div>

    ${rows(v.access).length ? html`<section class="ville-block" aria-labelledby="acces-t">
      <h2 id="acces-t">Venir au cabinet depuis ${city}</h2>
      <p class="ville-address">${icon.pin}<span><strong>${store.addressLine(p)}</strong><br>${store.accessLine(p)}</span></p>
      <dl class="ville-access">${rows(v.access).map((r) => html`<div><dt>${r[0]}</dt><dd>${typo(fillText(r[1]))}</dd></div>`)}</dl>
      <p class="small muted">Horaires et itinéraires : vérifiez toujours votre trajet sur le site d’Île-de-France Mobilités avant de partir.</p>
    </section>` : ''}

    ${v.focus_title ? html`<section class="ville-block" aria-labelledby="focus-t"><h2 id="focus-t">${em(v.focus_title)}</h2><div class="prose">${rich(v.focus_text, p)}</div></section>` : ''}

    ${cards.length ? html`<section class="ville-block" aria-labelledby="soins-t">
      <h2 id="soins-t">Les traitements proposés au cabinet</h2>
      <ul class="ville-treats">${cards.map((r) => { const link = href(r[4]); return html`<li>${link ? html`<a class="ville-treat-t" href="${link}">${r[0]}</a>` : html`<span class="ville-treat-t">${r[0]}</span>`}<span>${r[1]}</span>${r[3] ? html`<span class="ville-dur">Durée indicative : ${r[3]}</span>` : ''}</li>`; })}</ul>
      <p><a class="w-link-cta" href="${pages.traitements.path}">Tous les traitements</a></p>
    </section>` : ''}

    ${rows(v.why).length ? html`<section class="ville-block" aria-labelledby="why-t">
      <h2 id="why-t">Pourquoi les patients de ${city} nous choisissent</h2>
      <ul class="ville-why">${rows(v.why).map((r) => html`<li><h3>${r[0]}</h3><p>${typo(fillText(r[1]))}</p></li>`)}</ul>
    </section>` : ''}

    ${quiz.length ? html`<section class="ville-block ville-quiz" aria-labelledby="quiz-t" data-quiz>
      <h2 id="quiz-t">Ai-je besoin d’un orthodontiste ?</h2>
      <p class="muted small">${quiz.length} questions rapides. Vos réponses restent sur votre écran : rien n’est enregistré ni envoyé.</p>
      <form class="quiz-form" data-quiz-form>
        ${quiz.map((r, i) => html`<fieldset class="quiz-q"><legend><span class="quiz-n">${i + 1}</span>${r[0]}</legend>
          <label><input type="radio" name="q${i}" value="1" required> Oui</label>
          <label><input type="radio" name="q${i}" value="0"> Non</label>
          <label><input type="radio" name="q${i}" value="0.5"> Je ne sais pas</label></fieldset>`)}
        <button class="btn btn-primary" type="submit">Voir le résultat</button>
      </form>
      <div class="quiz-result" data-quiz-result aria-live="polite" hidden>
        <p data-quiz-yes hidden><strong>Un bilan orthodontique serait utile.</strong> Au moins une réponse évoque un point à faire vérifier. Le bilan permet de savoir s’il faut traiter, quand, et comment.</p>
        <p data-quiz-no hidden><strong>Pas de signe évident.</strong> Un contrôle reste conseillé vers 7 ans pour les enfants, ou si quelque chose vous gêne. Votre dentiste peut aussi vous orienter.</p>
        <p class="small muted">Ce questionnaire ne remplace pas un examen et ne constitue pas un avis médical.</p>
        ${rdvButton(p, '')}
      </div>
    </section>` : ''}

    ${v.pov_text ? html`<aside class="ville-pov" aria-label="Le point de vue du praticien">
      ${img(pov.photo, { sizes: '96px', className: 'ville-pov-photo' })}
      <div><p class="kicker">Mon point de vue</p><blockquote><p>${typo(v.pov_text)}</p></blockquote><p class="ville-pov-name">${pov.name}, ${pov.role}</p></div>
    </aside>` : ''}

    ${faq.length ? html`<section class="ville-block" aria-labelledby="faq-t">
      <h2 id="faq-t">Questions fréquentes des patients de ${city}</h2>
      ${faq.map((r) => html`<details class="faq-item"><summary>${typo(r[0])}</summary><div class="faq-answer"><p>${typo(fillText(r[1]))}</p></div></details>`)}
    </section>` : ''}

    ${rows(v.sources).length ? html`<section class="ville-sources" aria-labelledby="src-t"><h2 id="src-t">Liens utiles</h2>
      <ul>${rows(v.sources).map((r) => { const u = href(r[1]); return u ? html`<li><a href="${u}"${u.startsWith('http') ? raw(' target="_blank" rel="noopener"') : ''}>${r[0]}</a></li>` : ''; })}</ul></section>` : ''}
  </article>

  <aside class="ville-side">
    <div class="ville-author">
      ${img(author.photo, { sizes: '120px', className: 'ville-author-photo' })}
      <p class="kicker">Page rédigée par</p>
      <p class="ville-author-name"><a href="${pages.cabinet.path}#${author.anchor}">${author.name}</a></p>
      <p class="ville-author-role">${author.role}</p>
      ${author.facts.length ? html`<ul>${author.facts.slice(0, 3).map((f) => html`<li>${f}</li>`)}</ul>` : ''}
      ${profile ? html`<p><a class="text-link" href="${profile}" target="_blank" rel="noopener">Profil Doctolib<span class="sr-only"> (nouvel onglet)</span></a></p>` : ''}
      ${updated ? html`<p class="small muted">Mise à jour le ${dateFr(updated)}</p>` : ''}
    </div>
    <div class="ville-card">
      <p class="ville-card-title">Cabinet Wanono & Telegat</p>
      <p>${store.addressLine(p)}</p>
      <p><a href="${store.telHref(p.phone)}">${p.phone}</a></p>
      ${rdvButton(p, 'btn-block')}
      ${hoursTable(p)}
    </div>
  </aside>
</div>`;
  const ld = [businessLd(p), crumbsLd(trail), {
    '@context': 'https://schema.org', '@type': 'MedicalWebPage', '@id': config.siteUrl + path,
    name: title, url: config.siteUrl + path, inLanguage: 'fr-FR',
    about: { '@id': `${config.siteUrl}/#cabinet` },
    author: { '@type': 'Person', name: author.name, jobTitle: author.role, url: `${config.siteUrl}${pages.cabinet.path}#${author.anchor}`, ...(profile ? { sameAs: [profile] } : {}) },
    dateModified: updated ? String(updated).slice(0, 10) : undefined,
    spatialCoverage: { '@type': 'City', name: city },
  }];
  if (faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((r) => ({ '@type': 'Question', name: r[0], acceptedAnswer: { '@type': 'Answer', text: fillText(r[1]) } })) });
  return layout({
    practice: p, preview: ctx.preview, adminLink: `/admin/villes/${v.id}`,
    title: v.seo_title || `${title} | Cabinet Wanono & Telegat`,
    description: v.seo_description || '',
    path, active: '', pageClass: 'page-ville', body, ld, image: v.photoMedia,
  });
}

module.exports = { villePage, premiere, urgences, home, cabinet, traitements, treatment, parcours, honoraires, avantApres, videosPage, blogIndex, blogPost, faqPage, contact, simple, notFound };
