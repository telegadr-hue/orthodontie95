/* Site public : menu, sous-menus, comparateur avant/après, vidéos au clic, bulle Q. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---------------------------------------------------------------- Quiz « Ai-je besoin d'un orthodontiste ? » (rien n'est envoyé)
  $$('[data-quiz]').forEach(function (box) {
    var form = box.querySelector('[data-quiz-form]');
    var out = box.querySelector('[data-quiz-result]');
    if (!form || !out) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var checked = $$('input[type=radio]:checked', form);
      var flag = checked.some(function (r) { return r.value !== '0'; });
      out.querySelector('[data-quiz-yes]').hidden = !flag;
      out.querySelector('[data-quiz-no]').hidden = flag;
      out.hidden = false;
      out.setAttribute('tabindex', '-1');
      out.focus();
    });
  });

  // ---------------------------------------------------------------- Mesure d'audience anonyme
  // Aucun cookie, aucun stockage sur l'appareil : un simple signal par page vue et par clic utile.
  // Respecte « Do Not Track » et « Global Privacy Control ». Rien n'est envoyé en mode aperçu.
  var track = (function () {
    var off = navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true || /[?&]apercu/.test(location.search);
    return function (data) {
      if (off) return;
      data.p = location.pathname;
      var body = JSON.stringify(data);
      try {
        if (navigator.sendBeacon && navigator.sendBeacon('/api/s', body)) return;
      } catch (e) { /* repli ci-dessous */ }
      try { fetch('/api/s', { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }); } catch (e) { /* ignoré */ }
    };
  })();
  track({ t: 'pv', r: document.referrer || '', w: window.innerWidth });
  function zoneOf(el) {
    if (el.closest('.q-panel')) return 'bulle Q';
    if (el.closest('.mobile-bar')) return 'barre mobile';
    if (el.closest('.menu-extra')) return 'menu';
    if (el.closest('.site-header')) return 'en-tête';
    if (el.closest('.site-footer')) return 'pied de page';
    if (el.closest('.cta-band')) return 'bandeau final';
    if (el.closest('.visit')) return 'bloc accès';
    if (el.closest('.aside, .prep-card, .fees-aside')) return 'encadré latéral';
    if (el.closest('.hero, .page-head')) return 'haut de page';
    return 'contenu';
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a, button');
    if (!a) return;
    if (a.matches('[data-rdv]')) track({ t: 'ev', e: 'rdv', k: zoneOf(a) });
    else if (a.matches('a[href^="tel:"]')) track({ t: 'ev', e: 'call', k: zoneOf(a) });
    else if (a.matches('[data-yt]')) track({ t: 'ev', e: 'video', k: a.getAttribute('data-yt') });
    else if (a.matches('[data-print]')) track({ t: 'ev', e: 'print' });
    else if (a.matches('[data-q-open]') && a.getAttribute('aria-expanded') !== 'true') track({ t: 'ev', e: 'qopen' });
  }, true);

  // ---------------------------------------------------------------- Apparition au défilement (sous la ligne de flottaison uniquement)
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var targets = $$('main > section > .wrap > *, main > section:not(.doctors):not(.journey):not(.visit):not(.cta-band) > *, .steps > li, .doctor, .vq, .faq-group, .fee, .compare');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    var vh = window.innerHeight;
    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top > vh) { el.setAttribute('data-reveal', ''); io.observe(el); }
    });
    document.documentElement.classList.add('js');
  }

  // ---------------------------------------------------------------- Barre mobile : pas de doublon avec le bouton Doctolib du haut de page
  var bar = $('[data-mobile-bar]');
  var heroRdv = $('main [data-rdv]');
  if (bar && heroRdv && 'IntersectionObserver' in window && heroRdv.getBoundingClientRect().top < window.innerHeight) {
    new IntersectionObserver(function (entries) {
      bar.classList.toggle('is-compact', entries[0].isIntersecting);
    }).observe(heroRdv);
    bar.classList.add('is-compact');
  }

  // ---------------------------------------------------------------- En-tête
  var header = $('[data-header]');
  var onScroll = function () { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var menu = $('[data-menu]');
  var toggle = $('[data-menu-toggle]');
  function setMenu(open) {
    if (!menu || !toggle) return;
    if (open && header) document.documentElement.style.setProperty('--nav-top', header.getBoundingClientRect().bottom + 'px');
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.menu-toggle-label').textContent = open ? 'Fermer' : 'Menu';
    document.body.classList.toggle('menu-open', open);
  }
  if (toggle) toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });

  $$('[data-sub]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var li = btn.parentElement; var open = !li.classList.contains('is-open');
      $$('.has-sub.is-open').forEach(function (x) { if (x !== li) { x.classList.remove('is-open'); x.querySelector('[data-sub]').setAttribute('aria-expanded', 'false'); } });
      li.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.has-sub')) $$('.has-sub.is-open').forEach(function (x) { x.classList.remove('is-open'); x.querySelector('[data-sub]').setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.has-sub.is-open').forEach(function (x) { x.classList.remove('is-open'); x.querySelector('[data-sub]').setAttribute('aria-expanded', 'false'); });
    if (menu && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    if (panel && !panel.hidden) closeChat(true);
  });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1366 && menu && menu.classList.contains('is-open')) setMenu(false); });

  // ---------------------------------------------------------------- Avant / après
  $$('[data-compare]').forEach(function (fig) {
    var stage = $('.compare-stage', fig); var range = $('.compare-range', fig);
    var set = function (v) { stage.style.setProperty('--pos', v + '%'); };
    range.addEventListener('input', function () { set(range.value); });
    set(range.value);
  });

  // ---------------------------------------------------------------- Vidéos YouTube (chargées au clic)
  $$('[data-yt]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(btn.getAttribute('data-yt')) + '?autoplay=1&rel=0';
      f.title = btn.getAttribute('aria-label') || 'Vidéo';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      // YouTube refuse la lecture sans référent (erreur 153) : la page, elle, n'en envoie aucun par défaut
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      var wrap = document.createElement('div');
      wrap.className = 'yt';
      wrap.appendChild(f);
      btn.replaceWith(wrap);
      f.focus();
    });
  });

  // ---------------------------------------------------------------- Impression (check-list première consultation)
  $$('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });

  // ---------------------------------------------------------------- Urgences : filtre par appareil
  var urgFilters = $('[data-urg-filters]');
  if (urgFilters) {
    urgFilters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-urg-filter]'); if (!b) return;
      var key = b.getAttribute('data-urg-filter');
      $$('[data-urg-filter]', urgFilters).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $$('[data-urg-appliance]').forEach(function (it) {
        var a = it.getAttribute('data-urg-appliance');
        it.hidden = !!key && a !== key && a !== 'tous';
      });
    });
  }

  // ---------------------------------------------------------------- Bulle Q
  var panel = $('[data-q-panel]');
  var openers = $$('[data-q-open]');
  var log = $('[data-q-log]');
  var form = $('[data-q-form]');
  var input = form ? $('input', form) : null;
  var lastOpener = null;

  // Conversation conservée dans l'onglet (sessionStorage) : elle survit aux changements de page,
  // et disparaît à la fermeture de l'onglet. Rien n'est conservé sur le serveur pour cet usage.
  var STORE_KEY = 'q-conversation';
  var convo = (function () {
    try { var c = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null'); if (c && Array.isArray(c.items)) return c; } catch (e) { /* stockage indisponible */ }
    return { items: [], history: [] };
  })();
  var history = convo.history || [];
  function saveConvo() {
    convo.history = history;
    convo.items = convo.items.slice(-40);
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(convo)); } catch (e) { /* stockage indisponible : conversation limitée à la page */ }
    openers.forEach(function (o) { o.classList.toggle('has-convo', convo.items.length > 0); });
    var reset = $('[data-q-reset]'); if (reset) reset.hidden = !convo.items.length;
  }

  function openChat(from, quiet) {
    if (!panel) return;
    if (menu && menu.classList.contains('is-open')) setMenu(false);
    lastOpener = from || null;
    panel.hidden = false;
    if (log) log.scrollTop = log.scrollHeight; // affiche directement le dernier message
    openers.forEach(function (o) { o.setAttribute('aria-expanded', 'true'); });
    if (!quiet) setTimeout(function () { input && input.focus({ preventScroll: true }); }, 30);
  }
  function closeChat(restoreFocus) {
    panel.hidden = true;
    openers.forEach(function (o) { o.setAttribute('aria-expanded', 'false'); });
    if (restoreFocus && lastOpener) lastOpener.focus();
  }
  openers.forEach(function (o) {
    o.addEventListener('click', function () { panel.hidden ? openChat(o) : closeChat(true); });
  });
  var closeBtn = $('[data-q-close]');
  if (closeBtn) closeBtn.addEventListener('click', function () { closeChat(true); });

  // Ouverture automatique à l'arrivée sur le site, une fois par onglet : si le visiteur la ferme, elle ne se rouvre plus.
  // Sans prendre le focus (pas de clavier qui surgit sur mobile). Pas pour les navigateurs automatisés, sauf ?bulle=1 (tests).
  (function () {
    var forced = /[?&]bulle=1\b/.test(window.location.search);
    if (!panel || (navigator.webdriver && !forced)) return;
    try { if (sessionStorage.getItem('q-auto') && !forced) return; sessionStorage.setItem('q-auto', '1'); } catch (e) { return; }
    setTimeout(function () { if (panel.hidden) openChat(null, true); }, 1200);
  })();

  // Filet de sécurité : aucune balise technique ([[…]]) ne s'affiche, y compris dans une conversation déjà enregistrée
  function clean(text) { return String(text || '').replace(/\[\[[^\]]*\]\]/g, '').replace(/\[(?:FAQ|OFFICIELLE|PAGE|CHOIX)[^\]]*\]/gi, '').replace(/[ \t]{2,}/g, ' ').trim(); }
  function addMsg(text, who, extraNode) {
    if (who === 'bot') text = clean(text);
    var div = document.createElement('div');
    div.className = 'q-msg q-' + who;
    var p = document.createElement('p'); p.textContent = text; div.appendChild(p);
    if (extraNode) div.appendChild(extraNode);
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }
  // Boutons sous une réponse : page utile, rendez-vous Doctolib, appel
  function actionsNode(actions, only) {
    var list = (actions || []).filter(function (a) {
      if (only && only.indexOf(a.type) < 0) return false;
      return !(a.type === 'page' && a.href === window.location.pathname);
    });
    if (!list.length) return null;
    var wrap = document.createElement('div'); wrap.className = 'q-actions';
    list.forEach(function (a) {
      var el = document.createElement('a');
      el.className = 'q-chip q-chip-' + a.type;
      el.href = a.href;
      el.textContent = a.type === 'page' ? 'Voir : ' + a.label : a.label;
      if (a.type === 'rdv') { el.target = '_blank'; el.rel = 'noopener'; el.setAttribute('data-rdv', ''); }
      wrap.appendChild(el);
    });
    return wrap;
  }
  function fallback(reason, retryMessage) {
    var tpl = $('[data-q-fallback]');
    var node = tpl.content.firstElementChild.cloneNode(true);
    var t = $('[data-q-fallback-text]', node);
    t.textContent = reason === 'ip' ? 'Vous avez posé beaucoup de questions en peu de temps. Merci de réessayer un peu plus tard.'
      : reason === 'busy' ? 'Q est très sollicité en ce moment. Réessayez dans quelques secondes.'
      : reason === 'quota' ? 'L’assistant a atteint sa limite d’utilisation pour aujourd’hui.'
      : 'L’assistant n’est pas disponible pour le moment.';
    if (retryMessage && (reason === 'busy' || reason === 'unavailable')) {
      var rb = document.createElement('button');
      rb.type = 'button'; rb.className = 'q-retry'; rb.textContent = 'Réessayer';
      rb.addEventListener('click', function () { rb.disabled = true; ask(retryMessage, true); });
      t.after(rb);
    }
    log.appendChild(node);
    log.scrollTop = log.scrollHeight;
  }
  // Affichage progressif de la réponse (immédiat si l'utilisateur préfère moins d'animations)
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reveal(p, text, done) {
    if (calm || !text) { p.textContent = text || ''; done(); return; }
    var words = text.split(/(\s+)/); var i = 0;
    log.setAttribute('aria-busy', 'true');
    (function step() {
      i = Math.min(words.length, i + 3);
      p.textContent = words.slice(0, i).join('');
      log.scrollTop = log.scrollHeight;
      if (i < words.length) setTimeout(step, 28);
      else { log.removeAttribute('aria-busy'); done(); }
    })();
  }
  // Réponses en un clic proposées par Q
  function choicesNode(choices) {
    if (!choices || !choices.length) return null;
    var wrap = document.createElement('div'); wrap.className = 'q-choices'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', 'Réponses proposées');
    choices.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = c;
      b.addEventListener('click', function () { ask(c); });
      wrap.appendChild(b);
    });
    return wrap;
  }
  function ask(message, isRetry) {
    var sugg = $('[data-q-suggestions]'); if (sugg) sugg.remove();
    $$('.q-choices').forEach(function (c) { c.parentNode.removeChild(c); });
    if (!isRetry) { addMsg(message, 'user'); convo.items.push({ u: message }); saveConvo(); }
    convo.items.forEach(function (it) { delete it.c; }); // les réponses en un clic précédentes ne sont plus proposées
    var typing = document.createElement('div');
    typing.className = 'q-msg q-bot q-typing';
    typing.innerHTML = '<span class="sr-only">Q écrit…</span><span class="q-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    log.appendChild(typing); log.scrollTop = log.scrollHeight;
    var btn = $('button', form); btn.disabled = true;
    fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: message, history: history }) })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        typing.remove();
        if (data.fallback) {
          fallback(data.reason, message);
          if (data.suggestions && data.suggestions.length) {
            var d = document.createElement('div'); d.className = 'q-msg q-bot';
            var p = document.createElement('p'); p.textContent = 'Ces questions fréquentes peuvent vous aider :'; d.appendChild(p);
            data.suggestions.forEach(function (s) { var a = document.createElement('a'); a.href = '/questions-frequentes#q' + s.id; a.textContent = s.question; var pp = document.createElement('p'); pp.appendChild(a); d.appendChild(pp); });
            log.appendChild(d);
          }
          var fb = actionsNode(data.actions, ['rdv']);
          if (fb) { log.appendChild(fb); log.scrollTop = log.scrollHeight; }
          return;
        }
        var src = null;
        if (data.source === 'faq') { src = document.createElement('span'); src.className = 'q-source'; src.textContent = 'Réponse officielle du cabinet'; }
        var msgEl = addMsg('', 'bot', src);
        reveal(msgEl.querySelector('p'), clean(data.answer), function () {
          // Quand Q pose une question, on garde l'attention sur la réponse attendue (pas de lien vers une page)
          var acts = actionsNode(data.actions, data.choices && data.choices.length ? ['rdv', 'call'] : null);
          if (acts) msgEl.after(acts);
          var ch = choicesNode(data.choices);
          if (ch) (acts || msgEl).after(ch);
          log.scrollTop = log.scrollHeight;
        });
        history.push({ role: 'user', content: message }, { role: 'assistant', content: data.answer });
        history = history.slice(-10);
        convo.items.push({ b: data.answer, s: data.source, a: data.actions || [], c: data.choices || [] });
        saveConvo();
      })
      .catch(function () { typing.remove(); fallback('unavailable', message); })
      .then(function () { btn.disabled = false; input.focus({ preventScroll: true }); });
  }
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim(); if (!v) return;
    input.value = ''; ask(v);
  });
  $$('[data-q-suggest]').forEach(function (b) { b.addEventListener('click', function () { ask(b.textContent); }); });

  // Reprise de la conversation après un changement de page
  var welcomeHTML = log ? log.innerHTML : '';
  function renderConvo() {
    if (!log || !convo.items.length) return;
    var sugg = $('[data-q-suggestions]'); if (sugg) sugg.parentNode.removeChild(sugg);
    convo.items.forEach(function (it, i) {
      if (it.u) { addMsg(it.u, 'user'); return; }
      var src = null;
      if (it.s === 'faq') { src = document.createElement('span'); src.className = 'q-source'; src.textContent = 'Réponse officielle du cabinet'; }
      var el = addMsg(it.b, 'bot', src);
      var isLast = i === convo.items.length - 1;
      var acts = actionsNode(it.a, isLast && it.c && it.c.length ? ['rdv', 'call'] : null);
      if (acts) el.after(acts);
      var ch = isLast ? choicesNode(it.c) : null;
      if (ch) (acts || el).after(ch);
    });
    log.scrollTop = log.scrollHeight;
  }
  renderConvo();
  saveConvo();
  var resetBtn = $('[data-q-reset]');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    convo = { items: [], history: [] }; history = [];
    try { sessionStorage.removeItem(STORE_KEY); } catch (e) { /* ignoré */ }
    log.innerHTML = welcomeHTML;
    $$('[data-q-suggest]', log).forEach(function (b) { b.addEventListener('click', function () { ask(b.textContent); }); });
    saveConvo();
    input.focus({ preventScroll: true });
  });
})();
