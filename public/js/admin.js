/* Espace cabinet : menu mobile, photos, tableaux, confirmations, test de la bulle Q, cadrage. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var csrf = ($('meta[name="csrf"]') || {}).content;

  // Menu mobile
  var mb = $('[data-a-menu]');
  if (mb) mb.addEventListener('click', function () {
    var open = mb.getAttribute('aria-expanded') !== 'true';
    mb.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('a-nav-open', open);
  });

  // Éditeur de texte : pas de pièces jointes
  document.addEventListener('trix-file-accept', function (e) { e.preventDefault(); });

  // Aperçu immédiat d'une photo choisie
  $$('[data-image-field]').forEach(function (fs) {
    var img = $('[data-preview]', fs); var empty = $('[data-preview-empty]', fs);
    var show = function (src) { img.src = src; img.hidden = false; if (empty) empty.hidden = true; };
    var file = $('[data-file]', fs);
    if (file) file.addEventListener('change', function () {
      if (!file.files || !file.files[0]) return;
      show(URL.createObjectURL(file.files[0]));
      $$('[data-lib]', fs).forEach(function (r) { r.checked = false; });
      var lab = file.closest('label'); if (lab) lab.firstChild.textContent = 'Nouvelle photo : ' + file.files[0].name + ' ';
    });
    $$('[data-lib]', fs).forEach(function (r) {
      r.addEventListener('change', function () { if (r.checked) { show(r.getAttribute('data-src')); if (file) file.value = ''; } });
    });
  });

  // Tableaux de lignes (honoraires, repères…)
  $$('[data-rows]').forEach(function (fs) {
    var body = $('[data-rows-body]', fs);
    fs.addEventListener('click', function (e) {
      var row = e.target.closest('[data-row]');
      var rm = e.target.closest('[data-row-remove]');
      if (rm) {
        var rows = $$('[data-row]', body);
        if (rows.length > 1) row.remove();
        else $$('input, textarea', rows[0]).forEach(function (i) { i.value = ''; });
        markDirty();
      } else if (e.target.closest('[data-row-up]') && row.previousElementSibling) {
        body.insertBefore(row, row.previousElementSibling); markDirty(); e.target.focus();
      } else if (e.target.closest('[data-row-down]') && row.nextElementSibling) {
        body.insertBefore(row.nextElementSibling, row); markDirty(); e.target.focus();
      } else if (e.target.closest('[data-row-add]')) {
        var last = $$('[data-row]', body).pop();
        var clone = last.cloneNode(true);
        $$('input, textarea', clone).forEach(function (i) { i.value = ''; });
        body.appendChild(clone);
        $('input, textarea', clone).focus();
        markDirty();
      }
    });
  });

  // Confirmations
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-confirm]');
    if (b && !window.confirm(b.getAttribute('data-confirm'))) e.preventDefault();
  });

  // Compteurs de caractères (référencement)
  $$('[data-counter]').forEach(function (el) {
    var max = Number(el.getAttribute('data-counter'));
    var out = document.createElement('p'); out.className = 'a-counter'; el.after(out);
    var upd = function () { var n = el.value.length; out.textContent = n + ' / ' + max + ' caractères conseillés'; out.classList.toggle('a-over', n > max); };
    el.addEventListener('input', upd); upd();
  });

  // Avertissement si l'on quitte une page avec des modifications non enregistrées
  var dirty = false;
  function markDirty() { dirty = true; }
  $$('[data-dirty-guard]').forEach(function (f) {
    f.addEventListener('input', markDirty);
    f.addEventListener('trix-change', markDirty);
    f.addEventListener('submit', function (e) {
      var sub = e.submitter;
      if (!sub || sub.getAttribute('formtarget') !== '_blank') dirty = false;
      else setTimeout(function () { window.location.reload(); }, 1200);
    });
  });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  // Test de la bulle Q
  $$('[data-chat-tester]').forEach(function (box) {
    var form = $('[data-chat-test-form]', box); var out = $('[data-chat-test-out]', box);
    var history = [];
    var reset = $('[data-chat-test-reset]', box);
    if (reset) reset.addEventListener('click', function () { history = []; out.innerHTML = ''; form.message.value = ''; form.message.focus(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = form.message.value.trim(); if (!msg) return;
      form.message.value = '';
      send(msg);
    });
    function send(msg) {
      var turn = document.createElement('div'); turn.className = 'a-test-turn';
      var q = document.createElement('p'); q.className = 'a-test-q'; q.textContent = msg; turn.appendChild(q);
      var wait = document.createElement('p'); wait.className = 'a-dim'; wait.textContent = 'Réponse en cours…'; turn.appendChild(wait);
      out.appendChild(turn);
      fetch('/admin/api/chat-test', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({ message: msg, preview: form.preview.checked, history: history }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          wait.hidden = true;
          var p = document.createElement('div'); p.className = 'a-test-answer';
          var label = { faq: 'Réponse officielle citée mot pour mot', ai: 'Réponse rédigée par Q à partir des informations du cabinet', privacy: 'Message bloqué (données personnelles)' }[d.source];
          if (d.fallback) {
            label = d.reason === 'unconfigured' ? 'Clé Groq absente : seules les réponses officielles sont données' : d.reason === 'busy' ? 'Groq saturé (quota par minute) : le visiteur peut réessayer dans quelques secondes' : d.reason === 'quota' ? 'Limite d’utilisation atteinte : le visiteur voit la FAQ et les coordonnées' : 'Service indisponible : le visiteur voit la FAQ et les coordonnées';
          }
          var t = document.createElement('p'); t.className = 'a-badge a-badge-gold'; t.textContent = label || ''; p.appendChild(t);
          if (d.answer) { var a = document.createElement('p'); a.className = 'a-pre'; a.textContent = d.answer; p.appendChild(a); }
          if (d.choices && d.choices.length) {
            var cw = document.createElement('div'); cw.className = 'a-test-choices';
            d.choices.forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.className = 'a-btn a-btn-secondary a-btn-small'; b.textContent = c; b.addEventListener('click', function () { send(c); }); cw.appendChild(b); });
            p.appendChild(cw);
          }
          if (d.actions && d.actions.length) {
            var ac = document.createElement('p'); ac.className = 'a-dim';
            ac.textContent = 'Boutons proposés au visiteur : ' + d.actions.map(function (x) { return x.type === 'page' ? 'Voir : ' + x.label : x.label; }).join(' · ');
            p.appendChild(ac);
          }
          if (d.faqId) { var l = document.createElement('a'); l.href = '/admin/faq/' + d.faqId; l.textContent = 'Ouvrir la question « ' + (d.question || '') + ' »'; p.appendChild(l); }
          turn.appendChild(p);
          if (d.answer) { history.push({ role: 'user', content: msg }, { role: 'assistant', content: d.answer }); history = history.slice(-10); }
        })
        .catch(function () { wait.textContent = 'Erreur réseau.'; });
    }
  });

  // Info-bulle des graphiques (statistiques)
  var tip = null;
  document.addEventListener('mouseover', function (e) {
    var t = e.target.closest('[data-tip]');
    if (!t) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'a-tip'; document.body.appendChild(tip); }
    tip.textContent = t.getAttribute('data-tip'); tip.hidden = false;
  });
  document.addEventListener('mousemove', function (e) {
    if (tip && !tip.hidden) { tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; }
  });

  // Point de cadrage d'une photo
  var focal = $('[data-focal]');
  if (focal) {
    var dot = $('.a-focal-dot', focal); var input = $('[data-focal-input]');
    focal.addEventListener('click', function (e) {
      var r = focal.getBoundingClientRect();
      var x = Math.round(((e.clientX - r.left) / r.width) * 100); var y = Math.round(((e.clientY - r.top) / r.height) * 100);
      var v = Math.max(0, Math.min(100, x)) + '% ' + Math.max(0, Math.min(100, y)) + '%';
      input.value = v; dot.style.left = x + '%'; dot.style.top = y + '%';
      $$('[data-focal-preview]').forEach(function (i) { i.style.objectPosition = v; });
    });
  }
})();
