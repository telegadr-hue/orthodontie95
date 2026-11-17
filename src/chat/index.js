'use strict';
/**
 * Assistant « Q » : répond uniquement à partir des informations publiées par le cabinet.
 * 1. Filtre les données personnelles / de santé (rien n'est envoyé à Groq dans ce cas).
 * 2. Réponse officielle mot pour mot si une question de la FAQ marquée « officielle » correspond nettement.
 * 3. Sinon, appel Groq avec la base de connaissances (FAQ + coordonnées + pages), et possibilité pour le modèle
 *    de citer une réponse officielle via [[FAQ:id]] (remplacée par le texte exact côté serveur).
 */
const config = require('../config');
const { db, getSetting } = require('../db');
const store = require('../store');
const { pages, treatmentKeys } = require('../content');

// ------------------------------------------------------------- Normalisation / similarité
const STOP = new Set('a au aux avec ce ces cette dans de des du elle en est et il je la le les leur lui ma mais me mes mon ne nos notre nous on ou par pas pour qu que quel quelle quelles quels qui sa se ses son sur ta te tes ton tu un une vos votre vous y est-ce ce-que comment combien faut il-faut peut puis-je dois-je est-il cest quoi d l j n s t c m qu'.split(/\s+/));
function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function stem(w) { return w.length > 5 ? w.replace(/(ements|ement|ations|ation|ees|ee|es|s|x)$/, '') : w.replace(/s$/, ''); }
function tokens(s) { return norm(s).split(' ').filter((w) => w && !STOP.has(w) && w.length > 1).map(stem); }
function similarity(a, b) {
  const A = new Set(tokens(a)); const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let inter = 0; for (const t of A) if (B.has(t)) inter++;
  return inter / Math.sqrt(A.size * B.size);
}

// ------------------------------------------------------------- Données sensibles
const PII = [
  { re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, why: 'une adresse e-mail' },
  { re: /(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/, why: 'un numéro de téléphone' },
  { re: /\b[12]\s?\d{2}\s?(0[1-9]|1[0-2])\s?\d{2}\s?\d{3}\s?\d{3}(\s?\d{2})?\b/, why: 'un numéro de sécurité sociale' },
  { re: /\b(n[ée]e?|naissance)\b.{0,20}\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/i, why: 'une date de naissance' },
  { re: /\b(je m'?appelle|mon nom est|ma fille s'?appelle|mon fils s'?appelle)\b/i, why: 'un nom' },
];
function detectPersonal(message) {
  const hit = PII.find((x) => x.re.test(message));
  return hit ? hit.why : null;
}

// ------------------------------------------------------------- Limites d'usage
const ipHits = new Map(); // ip -> [timestamps]
let minuteHits = [];
function today() { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date()); }
function dailyCount() { return db.prepare('SELECT count FROM chat_usage WHERE day = ?').get(today())?.count || 0; }
function countUsage(field = 'count') {
  db.prepare(`INSERT INTO chat_usage (day, ${field}) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET ${field} = ${field} + 1`).run(today());
}
function checkLimits(ip, { admin = false } = {}) {
  const now = Date.now();
  minuteHits = minuteHits.filter((t) => now - t < 60_000);
  if (dailyCount() >= config.chat.dailyLimit) return 'daily';
  if (minuteHits.length >= config.chat.perMinute) return 'minute';
  if (!admin) {
    const list = (ipHits.get(ip) || []).filter((t) => now - t < 3_600_000);
    if (list.length >= config.chat.perIpHourly) { ipHits.set(ip, list); return 'ip'; }
    list.push(now); ipHits.set(ip, list);
    if (ipHits.size > 5000) for (const [k, v] of ipHits) if (!v.some((t) => now - t < 3_600_000)) ipHits.delete(k);
  }
  minuteHits.push(now);
  return null;
}

// ------------------------------------------------------------- Base de connaissances
function knowledge({ preview = false } = {}) {
  const p = store.practice();
  const faq = store.faqList({ preview }).map((f) => ({ ...f, answerText: store.fill(f.answer, p, 'text') }));
  const fees = (store.pageContent('honoraires', preview).fees || []).map((r) => `- ${r[0]} (${r[1]}) : ${r[2]}`).join('\n');
  const options = (store.pageContent('traitements', preview).options || []).map((r) => `- ${r[0]} — pour : ${r[1]} — durée indicative : ${r[2]} — ${r[3]}`).join('\n');
  const treatments = treatmentKeys.map((k) => {
    const c = store.pageContent(k, preview);
    return `### ${pages[k].title} (page ${pages[k].path})\n${c.lead}\n${store.plain(c.facts)}`;
  }).join('\n\n');
  const parcours = store.pageContent('parcours', preview);
  const urg = store.pageContent('urgences', preview);
  const prem = store.pageContent('premiere', preview);
  const premText = [`À apporter : ${(prem.bring_items || []).filter((r) => r[0]).map((r) => r[0]).join(' ; ')}.`,
    `Qui vient : ${store.plain(prem.who_text)}`, `Pendant le rendez-vous : ${store.plain(prem.during_text)}`].join('\n');
  const urgText = [`Urgence vraie : ${store.plain(store.fill(urg.alert_text, p, 'text'))}`,
    ...(urg.situations || []).filter((r) => r[0]).map((r) => `- ${r[0]} (${r[1]}) — en attendant : ${r[2]} — quand appeler : ${r[3]}`)].join('\n');
  const practiceText = [
    `Cabinet : ${p.name} (${p.practitioners}), orthodontistes à exercice exclusif.`,
    `Adresse : ${store.addressLine(p)}. Accès : ${store.accessLine(p)}`,
    `Téléphone : ${p.phone}. E-mail : ${p.email}.`,
    `Horaires : ${store.hoursText(p)}`,
    `Prise de rendez-vous : en ligne sur Doctolib (bouton « Prendre rendez-vous ») ou par téléphone.`,
  ].join('\n');
  const parcoursText = [1, 2, 3].map((n) => `Étape ${n} — ${parcours[`step${n}_title`]} (${parcours[`step${n}_meta`]}) : ${store.plain(parcours[`step${n}_text`])}`).join('\n');
  const sections = {
    practice: `## Coordonnées\n${practiceText}`,
    fees: `## Honoraires indicatifs\n${fees}`,
    options: `## Techniques proposées\n${options}`,
    treatmentLeads: `## Traitements (résumé)\n${treatmentKeys.map((k) => `- ${pages[k].title} : ${store.pageContent(k, preview).lead}`).join('\n')}`,
    treatments: Object.fromEntries(treatmentKeys.map((k) => { const c = store.pageContent(k, preview); return [k, `### ${pages[k].title}\n${c.lead}\n${store.plain(c.facts)}`]; })),
    parcours: `## Parcours de soins\n${parcoursText}`,
    premiere: `## Préparer la première consultation\n${premText}`,
    urgences: `## Urgences et incidents d'appareil\n${urgText}`,
  };
  return { p, faq, sections, text: `## Coordonnées\n${practiceText}\n\n## Honoraires indicatifs\n${fees}\n\n## Techniques proposées\n${options}\n\n## Pages traitements\n${treatments}\n\n## Parcours de soins\n${parcoursText}\n\n## Préparer la première consultation (page ${pages.premiere.path})\n${premText}\n\n## Urgences et incidents d'appareil (page ${pages.urgences.path})\n${urgText}` };
}

/** Pages du site liées au texte, par pertinence décroissante. */
function pageScores(text) {
  const t = ` ${norm(text)} `;
  return Object.entries(PAGE_HINTS).map(([key, words]) => [key, words.filter((w) => t.includes(` ${w}`)).length])
    .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

/** Informations envoyées à l'IA pour ce message : l'essentiel + ce qui concerne la conversation (quota Groq). */
function contextText(kb, query) {
  const keys = pageScores(query);
  const q = ` ${norm(query)} `;
  const S = kb.sections;
  const parts = [S.practice, S.fees, S.options];
  const tk = keys.filter((k) => S.treatments[k]).slice(0, 2);
  if (tk.length) parts.push(`## Détails\n${tk.map((k) => S.treatments[k]).join('\n\n')}`);
  else parts.push(S.treatmentLeads);
  if (keys.includes('parcours') || keys.includes('premiere') || /( consult| bilan| rendez| premier| premiere)/.test(q)) parts.push(S.parcours);
  if (keys.includes('premiere') || /( apporter| document| carte vitale| premiere consultation)/.test(q)) parts.push(S.premiere);
  if (keys.includes('urgences')) parts.push(S.urgences);
  return parts.join('\n\n');
}

function rankFaq(question, faq) {
  return faq.map((f) => ({ f, score: Math.max(similarity(question, f.question), 0.6 * similarity(question, `${f.question} ${f.answerText}`)) }))
    .sort((a, b) => b.score - a.score);
}

const VERBATIM_THRESHOLD = 0.62;

function assistantSettings() {
  return { notes: '', allowGeneral: true, ...(getSetting('assistant', {}) || {}) };
}

function systemPrompt(kb, query = '') {
  const st = assistantSettings();
  const notes = String(st.notes || '').trim();
  // FAQ : seulement les questions les plus proches de la conversation (8 au plus)
  const ranked = query ? rankFaq(query, kb.faq).filter((r) => r.score > 0.08).slice(0, 6).map((r) => r.f) : kb.faq;
  const faqText = (ranked.length ? ranked : kb.faq.slice(0, 6)).map((f) => `• Question n°${f.id}${f.verbatim ? ' (réponse officielle)' : ''} : ${f.question}\n  Réponse : ${f.answerText}`).join('\n\n');
  return `Tu es « Q », l'assistant conversationnel du cabinet d'orthodontie Wanono & Telegat à Montmorency (Drs Jérôme Wanono et Narcisa Telegat).
Tu mènes une vraie conversation, en français, avec chaleur et simplicité, comme un membre attentionné de l'équipe d'accueil qui veut éclairer le patient.

TA FAÇON DE CONVERSER
- Réponds TOUJOURS d'abord à ce qui est demandé, avec ce que tu sais. Ne te contente jamais de renvoyer vers le cabinet si tu peux déjà apporter une partie de la réponse.
- Sois bref et naturel : 2 à 5 phrases, pas de liste sauf si elle aide vraiment, pas de formule administrative.
- Tiens compte de toute la conversation : ne redemande jamais une information déjà donnée, fais le lien avec ce qui a été dit.
- Pose UNE question en retour seulement si la réponse dépend vraiment d'un élément que tu ignores (par exemple : pour soi ou pour un enfant ; enfant, adolescent ou adulte ; bagues ou gouttières ; première consultation ou traitement en cours ; ce qui motive la demande : esthétique, gêne, conseil du dentiste). Si tu peux répondre utilement sans, ne pose pas de question.
- Quand tu poses une question à choix simples, ajoute à la fin la balise [[CHOIX: réponse 1 | réponse 2 | réponse 3]] (2 à 4 réponses courtes, 1 à 4 mots chacune, du point de vue du patient, ex. [[CHOIX: Pour moi | Pour mon enfant]]).
- Quand c'est pertinent, propose la suite logique : préparer la première consultation, prendre rendez-vous, voir une page utile.

LIMITES À RESPECTER ABSOLUMENT
1. Pour tout ce qui concerne le cabinet (tarifs, horaires, délais, paiement, accès, équipe, traitements proposés), utilise UNIQUEMENT les informations ci-dessous. N'invente jamais un tarif, un horaire, un délai, un nom, un moyen de paiement ou un service.
2. Si une information sur le cabinet manque, dis-le simplement et invite à appeler le ${kb.p.phone}.${st.allowGeneral ? `
3. Tu peux expliquer en termes généraux et prudents les notions d'orthodontie (malocclusion, béance, articulé croisé, types d'appareils, contention, déroulé habituel d'un traitement…), sans chiffre précis non fourni ci-dessous, en rappelant quand c'est utile que chaque situation est différente et que seul un examen permet de conclure.` : `
3. Ne donne pas d'explication médicale générale au-delà des informations ci-dessous.`}
4. Ne pose jamais de diagnostic et ne recommande jamais un traitement pour une personne en particulier. Tu peux expliquer les options possibles en général, puis dire que l'orthodontiste choisira après l'examen.
5. Ne demande JAMAIS de données personnelles ou de santé (nom, date de naissance, coordonnées, symptômes détaillés, antécédents). Une tranche d'âge (enfant, adolescent, adulte) suffit. Si la personne en donne, rappelle-lui gentiment de ne pas le faire.
6. Incident d'appareil (bague décollée, fil qui pique, gouttière perdue ou cassée, contention décollée…) : donne les consignes de la section « Urgences et incidents d'appareil » (que faire en attendant, quand appeler). Urgence vraie (choc, dent cassée ou déplacée, gonflement, fièvre) : donne d'abord le téléphone du cabinet et le 15 en dehors des horaires.
7. Réponses officielles : si la question porte sur UN seul sujet couvert par une « réponse officielle », réponds par la balise [[FAQ:n]] où n est uniquement le numéro (exemple exact : [[FAQ:7]]) ; elle sera remplacée par le texte validé par le cabinet. Tu peux ajouter après UNE phrase de relance, sans répéter la réponse. Si ta réponse couvre plusieurs sujets, rédige-la toi-même SANS aucune balise FAQ, en reprenant exactement les chiffres et formulations des réponses officielles. N'écris jamais « OFFICIELLE », « id= » ni d'autre balise que [[FAQ:n]], [[CHOIX:…]] et [[PAGE:…]].
8. Les informations de la FAQ priment sur tout le reste.
9. Ne parle que du cabinet, de l'orthodontie et de la santé bucco-dentaire liée ; décline poliment les autres sujets.
10. Pour prendre rendez-vous : bouton « Prendre rendez-vous » (Doctolib) ou téléphone. N'écris jamais d'URL ni de mise en forme Markdown.
11. Tout à la fin, ajoute la balise [[PAGE:clé]] de la page du site la plus utile pour aller plus loin, choisie dans cette liste (ou aucune) : ${Object.keys(PAGE_HINTS).join(', ')}.

=== FAQ VALIDÉE PAR LE CABINET ===
${faqText}

=== INFORMATIONS DU CABINET ===
${query ? contextText(kb, query) : kb.text}${notes ? `

=== INFORMATIONS PRATIQUES VALIDÉES PAR LE CABINET (non publiées sur le site, utilisables dans tes réponses) ===
${store.fill(notes, kb.p, 'text').slice(0, 2500)}` : ''}`;
}

// Modèles préférés, dans l'ordre (le catalogue Groq évolue : les modèles retirés renvoient 404)
const PREFERRED = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'meta-llama/llama-4-maverick-17b-128e-instruct', 'moonshotai/kimi-k2-instruct', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
let discovered = null; // modèles disponibles, découverts en cas de 404
let discoveredAt = 0;

function bodyFor(model, messages, minimal = false) {
  const body = { model, messages, temperature: 0.4 };
  if (minimal) return { ...body, max_completion_tokens: 700 };
  if (/gpt-oss/.test(model)) Object.assign(body, { reasoning_effort: 'low', include_reasoning: false, max_completion_tokens: 700 });
  else if (/qwen3/.test(model)) Object.assign(body, { reasoning_format: 'hidden', max_completion_tokens: 700 });
  else body.max_completion_tokens = 500;
  return body;
}

async function callGroq(messages, model, minimal = false) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), config.groq.timeoutMs);
  try {
    const res = await fetch(`${config.groq.base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.groq.apiKey}` },
      body: JSON.stringify(bodyFor(model, messages, minimal)),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      let detail = '';
      try { detail = (await res.json())?.error?.message || ''; } catch { /* corps vide */ }
      const err = new Error(`Groq HTTP ${res.status} (modèle ${model})${detail ? ` : ${detail}` : ''}`);
      err.status = res.status;
      err.retryAfter = Number(res.headers.get('retry-after')) || null;
      throw err;
    }
    const data = await res.json();
    return String(data.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  } finally { clearTimeout(timer); }
}

/** Liste des modèles de discussion disponibles pour la clé (mise en cache 6 h). */
async function availableModels() {
  if (discovered && Date.now() - discoveredAt < 6 * 3600_000) return discovered;
  const res = await fetch(`${config.groq.base}/models`, { headers: { Authorization: `Bearer ${config.groq.apiKey}` } });
  if (!res.ok) throw new Error(`Groq /models HTTP ${res.status}`);
  const ids = ((await res.json()).data || []).filter((m) => m.active !== false).map((m) => m.id)
    .filter((id) => !/whisper|guard|tts|playai|orpheus|distil|compound|safeguard|prompt-guard|deepseek|allam|saba/i.test(id));
  discovered = [...PREFERRED.filter((id) => ids.includes(id)), ...ids.filter((id) => !PREFERRED.includes(id))];
  discoveredAt = Date.now();
  console.log('[chat] Modèles Groq disponibles :', discovered.join(', '));
  return discovered;
}

// Diagnostic consultable dans l'administration (Réglages de Q)
const diag = { lastOk: null, lastError: null, lastModel: null, lastPromptTokens: null };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Essaie le modèle configuré, puis le modèle de secours, puis d'autres modèles disponibles pour la clé
 * (chaque modèle a son propre quota chez Groq). Sur saturation courte (429 avec délai ≤ 6 s), attend puis réessaie.
 */
async function generate(messages) {
  const tried = new Set();
  let lastErr;
  diag.lastPromptTokens = Math.round(messages.reduce((n, m) => n + m.content.length, 0) / 3.6);
  const attempt = async (model) => {
    if (!model || tried.has(model)) return null;
    tried.add(model);
    try {
      const out = await callGroq(messages, model);
      if (out) { diag.lastOk = new Date().toISOString(); diag.lastModel = model; }
      return out;
    } catch (e) {
      lastErr = e; console.warn('[chat]', e.message);
      diag.lastError = { at: new Date().toISOString(), message: e.message, status: e.status };
      if (e.status !== 400) return null;
      // Paramètre optionnel refusé : nouvel essai avec une requête minimale
      try { return await callGroq(messages, model, true); } catch (e2) { lastErr = e2; console.warn('[chat]', e2.message); return null; }
    }
  };
  let text = await attempt(config.groq.model);
  if (text) return text;
  if (lastErr && lastErr.status === 401) throw lastErr; // clé invalide : inutile d'insister
  text = await attempt(config.groq.fallbackModel);
  if (text) return text;
  if (lastErr && [400, 404, 429, 503].includes(lastErr.status)) {
    try {
      for (const m of (await availableModels()).filter((x) => !tried.has(x)).slice(0, 3)) { text = await attempt(m); if (text) return text; }
    } catch (e) { console.warn('[chat]', e.message); }
  }
  // Saturation passagère : courte attente puis dernier essai sur le modèle principal
  if (lastErr && lastErr.status === 429 && lastErr.retryAfter && lastErr.retryAfter <= 6) {
    await sleep(lastErr.retryAfter * 1000 + 300);
    tried.delete(config.groq.model);
    text = await attempt(config.groq.model);
    if (text) return text;
  }
  throw lastErr || new Error('Groq : aucune réponse');
}
const diagnostic = () => ({ ...diag, model: config.groq.model, fallbackModel: config.groq.fallbackModel, hasKey: !!config.groq.apiKey });

function cleanHistory(history) {
  if (!Array.isArray(history)) return [];
  return history.slice(-10).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
}

/**
 * Réponse à une question. Retourne { answer, source, faqId? } ou { fallback: true, reason, answer? }
 * opts: preview (brouillons FAQ), admin (pas de limite par IP), ip
 */
async function respond(message, history, opts = {}) {
  const msg = String(message || '').trim().slice(0, 400);
  if (!msg) return { fallback: true, reason: 'empty' };

  const personal = detectPersonal(msg);
  if (personal) {
    return { source: 'privacy', answer: `Votre message semble contenir ${personal}. Pour protéger votre vie privée, il n'a pas été envoyé. Merci de ne saisir aucune donnée personnelle ou de santé : pour une question sur votre situation, appelez le cabinet.` };
  }

  const kb = knowledge({ preview: opts.preview });
  const ranked = rankFaq(msg, kb.faq);
  const best = ranked[0];
  const withActions = (o, tagKey) => ({ ...o, actions: actionsFor({ question: msg, answerText: o.answer, faq: o.faqId ? kb.faq.find((x) => x.id === o.faqId) : null, tagKey, fallback: !!o.fallback }) });
  const hist = cleanHistory(history);
  // Réponse officielle immédiate (sans IA) seulement en début de conversation ; ensuite, Q répond en tenant compte du fil
  if (!hist.length && best && best.f.verbatim && best.score >= VERBATIM_THRESHOLD) {
    return withActions({ source: 'faq', faqId: best.f.id, answer: best.f.answerText, question: best.f.question });
  }

  if (!config.groq.apiKey) return withActions({ fallback: true, reason: 'unconfigured', suggestions: ranked.slice(0, 3).filter((r) => r.score > 0.3).map((r) => ({ id: r.f.id, question: r.f.question })) });

  const limited = checkLimits(opts.ip || 'unknown', { admin: opts.admin });
  if (limited) {
    countUsage('fallbacks');
    return withActions({ fallback: true, reason: limited === 'ip' ? 'ip' : 'quota', suggestions: ranked.slice(0, 3).filter((r) => r.score > 0.3).map((r) => ({ id: r.f.id, question: r.f.question })) });
  }

  const query = [msg, ...hist.filter((m) => m.role === 'user').slice(-2).map((m) => m.content)].join(' ');
  const messages = [{ role: 'system', content: systemPrompt(kb, query) }, ...hist, { role: 'user', content: msg }];
  let text;
  try {
    countUsage();
    text = await generate(messages);
  } catch (e) {
    console.warn('[chat] Groq indisponible :', e.message);
    countUsage('fallbacks');
    return withActions({ fallback: true, reason: e.status === 429 ? 'busy' : 'unavailable', suggestions: ranked.slice(0, 3).filter((r) => r.score > 0.3).map((r) => ({ id: r.f.id, question: r.f.question })) });
  }

  // Page proposée
  const pageTag = text.match(/\[\[\s*PAGE\s*:\s*([a-z]+)\s*\]\]/i);
  const tagKey = pageTag ? pageTag[1].toLowerCase() : null;
  text = text.replace(/\[\[\s*PAGE\s*:[^\]]*\]\]/gi, '');
  // Réponses en un clic proposées par Q
  let choices = [];
  const choiceTag = text.match(/\[\[\s*CHOIX\s*:([^\]]*)\]\]/i);
  if (choiceTag) {
    choices = choiceTag[1].split('|').map((c) => c.trim().replace(/[«»"]/g, '')).filter((c) => c && c.length <= 40).slice(0, 4);
    text = text.replace(/\[\[\s*CHOIX\s*:[^\]]*\]\]/gi, '');
  }
  // Réponses officielles : toutes les formes de balise que le modèle peut produire
  // ([[FAQ:7]], [[FAQ:id=7]], [[OFFICIELLE:id=7]], [OFFICIELLE id=7]…)
  let source = 'ai'; let faqId = null; let question = null;
  const TAG = /\[\[?\s*(?:FAQ|OFFICIELLE)\s*[:\s]\s*(?:n°|no|id\s*=)?\s*(\d+)\s*\]?\]/gi;
  const ids = [...text.matchAll(TAG)].map((m) => Number(m[1]));
  if (ids.length) {
    const rest = text.replace(TAG, ' ').replace(/[ \t]{2,}/g, ' ').trim();
    const official = [...new Set(ids)].map((id) => kb.faq.find((x) => x.id === id)).filter(Boolean);
    if (official.length === 1 && rest.length < 200) {
      // Réponse centrée sur une réponse officielle : texte exact validé par le cabinet, puis relance éventuelle
      const f = official[0];
      source = 'faq'; faqId = f.id; question = f.question;
      text = rest ? `${f.answerText}\n\n${rest}` : f.answerText;
    } else {
      // Réponse rédigée couvrant plusieurs sujets : on garde le texte de Q, sans balise
      text = rest;
    }
  }
  // Filet de sécurité : aucune balise technique ne doit jamais s'afficher
  text = text.replace(/\[\[[^\]]*\]\]/g, '').replace(/\[(?:FAQ|OFFICIELLE|PAGE|CHOIX)[^\]]*\]/gi, '');
  text = text.replace(/https?:\/\/\S+/g, '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) return withActions({ fallback: true, reason: 'unavailable' });
  return withActions({ source, faqId, question, answer: text.slice(0, 1500), choices }, tagKey);
}

// ------------------------------------------------------------- Actions proposées sous les réponses
// Pages que Q peut proposer, avec des mots-clés pour la détection automatique (repli)
const PAGE_HINTS = {
  premiere: ['apporter', 'preparer', 'document', 'carte vitale', 'premiere consultation', 'premier rendez'],
  honoraires: ['tarif', 'prix', 'cout', 'combien', 'rembours', 'mutuelle', 'devis', 'secu', 'payer', 'euros'],
  contact: ['adresse', 'acces', 'venir', 'parking', 'horaire', 'ouvert', 'ferme', 'plan', 'itineraire', 'trouve', 'metro', 'bus', 'gare'],
  urgences: ['decolle', 'casse', 'pique', 'perdu', 'urgence', 'blesse', 'mal ', 'douleur', 'fil ', 'tombe', 'abime'],
  parcours: ['deroule', 'bilan', 'etape', 'parcours', 'plan de traitement'],
  invisalign: ['invisalign', 'aligneur', 'gouttiere transparente', 'angel', 'invisible'],
  precoce: ['enfant', 'age', 'ans ', 'precoce', 'dents de lait', 'fils', 'fille'],
  disjoncteur: ['disjoncteur', 'palais'],
  extractions: ['extraction', 'premolaire', 'enlever', 'arracher'],
  kine: ['kine', 'deglutition', 'respiration', 'langue', 'atm'],
  bruxisme: ['grince', 'serre les dents', 'bruxisme', 'gouttiere de nuit', 'machoire'],
  traitements: ['bagues', 'multi-attache', 'ceramique', 'linguale', 'contention', 'adulte', 'appareil'],
  avantapres: ['avant apres', 'avant/apres', 'resultat', 'photos'],
  videos: ['video', 'brossage', 'brosser'],
  cabinet: ['equipe', 'docteur', 'praticien', 'wanono', 'telegat', 'qui sont'],
};
const BOOKING = /(rendez|rdv|reserv|doctolib|creneau|disponib|prendre un r|venir vous voir|consulter|consultation)/;

function pageLink(key) {
  const pg = pages[key];
  return pg ? { type: 'page', key, label: pg.nav || pg.title, href: pg.path } : null;
}
function guessPage(text) {
  const t = ` ${norm(text)} `;
  let best = null; let score = 0;
  for (const [key, words] of Object.entries(PAGE_HINTS)) {
    const sc = words.filter((w) => t.includes(` ${w}`)).length;
    if (sc > score) { score = sc; best = key; }
  }
  return best;
}
/** Boutons à afficher sous une réponse : page utile, rendez-vous, appel. */
function actionsFor({ question, answerText = '', faq, tagKey, fallback }) {
  const p = store.practice();
  const out = [];
  const key = (tagKey && pages[tagKey] && tagKey) || (faq && faq.link && pages[faq.link] && faq.link) || guessPage(question) || (fallback ? 'faq' : null);
  if (key && !['accueil', 'mentions', 'confidentialite'].includes(key)) out.push(pageLink(key));
  const q = norm(question); const a = norm(answerText);
  const urgent = key === 'urgences' && /(urgence| 15 |choc|gonfl|dent cassee)/.test(` ${q} ${a} `);
  if (BOOKING.test(q) || /prendre rendez-vous|doctolib/.test(a) || fallback) out.push({ type: 'rdv', label: 'Prendre rendez-vous', href: p.doctolibUrl });
  if (urgent || fallback || (key === 'urgences' && /appel/.test(a))) out.push({ type: 'call', label: `Appeler le ${p.phone}`, href: store.telHref(p.phone) });
  return out.filter(Boolean).slice(0, 3);
}

const LOG_DAYS = 90;
/** Réponse + journal (questions publiques uniquement, sans données personnelles, conservées 90 jours). */
async function answer(message, history, opts = {}) {
  const out = await respond(message, history, opts);
  if (opts.log && out.source !== 'privacy' && out.reason !== 'empty') {
    try {
      const q = String(message || '').trim().slice(0, 400);
      const ctx = cleanHistory(history).slice(-4).map((m) => ({ role: m.role, content: m.content.slice(0, 400) }));
      out.logId = db.prepare('INSERT INTO chat_log (question, answer, source, faq_id, context) VALUES (?,?,?,?,?)')
        .run(q, out.answer || null, out.fallback ? `fallback:${out.reason}` : out.source, out.faqId || null, ctx.length ? JSON.stringify(ctx) : null).lastInsertRowid;
      const st = require('../stats');
      st.record('q', guessPage(q) || 'autre');
      st.record('q_outcome', out.fallback ? 'sans réponse' : out.source === 'faq' ? 'officielle' : 'rédigée');
      if (Math.random() < 0.05) db.prepare(`DELETE FROM chat_log WHERE created_at < datetime('now', '-${LOG_DAYS} days')`).run();
    } catch (e) { console.warn('[chat] journal :', e.message); }
  }
  return out;
}

module.exports = { diagnostic, actionsFor, PAGE_HINTS, assistantSettings, LOG_DAYS, answer, similarity, detectPersonal, knowledge, systemPrompt, dailyCount, today };
