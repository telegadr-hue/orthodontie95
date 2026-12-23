'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const config = require('./config');
const { db, S, getSetting, setSetting, seedBlock } = require('./db');
const { ingest, getMedia, removeMediaFiles } = require('./media');
const { pages } = require('./content');

const SEED_DIR = path.join(__dirname, '..', 'seed', 'images');

const DOCTOLIB_OLD = 'https://www.doctolib.fr/cabinet-dentaire/montmorency/cabinet-des-docteurs-narcisa-telegat-et-jerome-wanono-et-laura-benchabat/booking?profile_skipped=true';
const DOCTOLIB = 'https://www.doctolib.fr/cabinet-dentaire/montmorency/cabinet-des-docteurs-narcisa-telegat-et-jerome-wanono-et-laura-benchabat/booking/motives?specialityId=270&telehealth=false&placeId=practice-93427&source=profile';

// Horaires confirmés par le cabinet (novembre 2026)
const CONFIRMED_HOURS = [
  { day: 'Lundi', text: '11h – 18h30' },
  { day: 'Mardi', text: '10h – 19h30' },
  { day: 'Mercredi', text: '9h – 13h30 / 14h30 – 19h30' },
  { day: 'Jeudi', text: 'Fermé' },
  { day: 'Vendredi', text: '10h – 19h30' },
  { day: 'Samedi', text: 'Fermé' },
  { day: 'Dimanche', text: 'Fermé' },
];

const defaultPractice = {
  name: "Cabinet d'orthodontie Wanono & Telegat",
  practitioners: 'Dr Jérôme Wanono & Dr Narcisa Telegat',
  phone: '01 34 12 53 47',
  email: 'orthoradio1@gmail.com',
  street: '99 avenue Charles de Gaulle',
  postalCode: '95160',
  city: 'Montmorency',
  access: 'Bâtiment B — entrée par la rue des Sablons.',
  doorCode: '2018',
  showDoorCode: false,
  doctolibUrl: DOCTOLIB,
  youtubeUrl: 'https://www.youtube.com/@jeromew9038',
  instagramUrl: 'https://www.instagram.com/orthodontiemontmorency',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61590309714274',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=99+avenue+Charles+de+Gaulle+95160+Montmorency',
  lat: '48.977373',
  lng: '2.313908',
  hours: CONFIRMED_HOURS,
  hoursNote: 'Prise de rendez-vous en ligne 24 h/24 sur Doctolib.',
  hoursConfirmed: true,
};

const APPAREIL_ANSWER_OLD = 'Appelez le cabinet au {{telephone}} : le secrétariat vous indiquera la marche à suivre et, si besoin, un rendez-vous. L’assistant en ligne ne peut pas donner d’avis sur votre situation.';
const APPAREIL_ANSWER = 'Consultez la page « Urgences & conseils » du site : elle indique, incident par incident, que faire en attendant et quand appeler. En cas de doute, appelez le cabinet au {{telephone}}. Choc, dent cassée ou gonflement en dehors des horaires : composez le 15.';
const BRING_ANSWER = 'Pensez à apporter votre carte Vitale, votre carte de mutuelle, le courrier de votre dentiste s’il vous a orienté, vos radiographies récentes si vous en avez, la liste de vos traitements en cours et, pour un enfant, son carnet de santé. Un parent doit accompagner un patient mineur. La check-list complète est sur la page « Préparer ma première consultation ».';
const SAMEDI_ANSWER = 'Non, le cabinet est fermé le samedi et le dimanche. Vous pouvez réserver en ligne sur Doctolib à toute heure. Horaires complets : {{horaires}}';

const faqSeed = [
  ['Rendez-vous & accès', 'Comment prendre rendez-vous ?', 'Le plus simple est de réserver en ligne sur Doctolib, à toute heure : {{doctolib}}. Vous pouvez aussi appeler le secrétariat au {{telephone}} pendant les horaires d’ouverture.', 1],
  ['Rendez-vous & accès', 'Quels sont les horaires du cabinet ?', 'Le cabinet est ouvert : {{horaires}}', 1],
  ['Rendez-vous & accès', 'Où se trouve le cabinet et comment y accéder ?', 'Le cabinet se trouve au {{adresse}}. {{acces}}', 1],
  ['Rendez-vous & accès', 'Le cabinet est-il ouvert le samedi ?', SAMEDI_ANSWER, 0],
  ['Première consultation', 'Comment se passe la première consultation ?', 'La consultation initiale dure en général 15 à 20 minutes. Le praticien écoute votre demande, examine les dents, les mâchoires et le visage, puis indique si un traitement est nécessaire et à quel moment. S’il est trop tôt, notamment chez l’enfant, une surveillance est proposée tous les 6, 9 ou 12 mois.', 0],
  ['Première consultation', 'Que dois-je apporter à la première consultation ?', BRING_ANSWER, 0],
  ['Première consultation', 'Combien coûte la première consultation ?', 'La première consultation est à 23 €. Le bilan orthodontique complet (empreintes 3D, radiographies, plan de traitement) est à 180 €.', 1],
  ['Première consultation', 'Que comprend le bilan orthodontique ?', 'Le bilan comprend des empreintes numériques réalisées avec une caméra 3D (sans pâte), une radiographie panoramique et une téléradiographie de profil, ainsi que des photos des dents et du visage. L’orthodontiste analyse ensuite ces données et vous présente ses conclusions et un devis lors d’un rendez-vous dédié.', 0],
  ['Enfants', 'À quel âge faut-il faire consulter son enfant ?', 'Un premier bilan est recommandé dès 6 ou 7 ans. Seuls 15 % environ des enfants vus à cet âge ont besoin d’un traitement immédiat ; pour les autres, une simple surveillance suffit.', 0],
  ['Enfants', 'Mon enfant aura-t-il forcément un appareil ?', 'Non. Consulter tôt ne signifie pas repartir avec un appareil : c’est d’abord un bilan de croissance. Dans la grande majorité des cas, on se revoit simplement pour un contrôle.', 0],
  ['Enfants', 'Qu’est-ce qu’un disjoncteur maxillaire ?', 'C’est un appareil qui élargit un palais trop étroit, par exemple en cas d’articulé croisé. Il est le plus efficace vers 7 à 9 ans, quand la suture du palais n’est pas encore soudée. Au cabinet, il est conçu sur mesure à partir d’une empreinte numérique.', 0],
  ['Tarifs & remboursements', 'Les traitements sont-ils remboursés ?', 'Avant 16 ans, les traitements sont pris en charge en partie par l’Assurance maladie, sur accord préalable. Après 16 ans, ils ne sont pas remboursés par l’Assurance maladie, mais de nombreuses mutuelles proposent un forfait. Un devis détaillé vous est remis pour votre mutuelle.', 1],
  ['Tarifs & remboursements', 'Quels sont les tarifs des traitements ?', 'À titre indicatif : semestre de traitement enfant à partir de 750 €, semestre adulte à partir de 950 €, traitement complet par aligneurs Invisalign ou Angel Aligner de 3 500 € à 6 500 € selon la complexité, contention à partir de 350 €. Un devis personnalisé est remis après le bilan.', 1],
  ['Traitements', 'Quels traitements propose le cabinet ?', 'Le cabinet pratique exclusivement l’orthodontie, pour les enfants, les adolescents et les adultes : bagues métal ou céramique, aligneurs transparents Invisalign et Angel Aligner, traitements précoces dont le disjoncteur maxillaire, gouttières de libération occlusale pour le bruxisme, et contention. Une collaboration avec un kinésithérapeute maxillo-facial est possible.', 0],
  ['Traitements', 'Bagues ou aligneurs : quelle différence ?', 'Les bagues (métal ou céramique) sont collées sur les dents et permettent un contrôle très précis, y compris dans les cas complexes ou avec extractions. Les aligneurs sont des gouttières transparentes amovibles, plus discrètes, à porter environ 22 heures par jour. Le choix se fait après le bilan, selon votre situation.', 0],
  ['Traitements', 'Combien de temps faut-il porter des aligneurs ?', 'Chaque jeu d’aligneurs se porte environ 22 heures sur 24, pendant deux semaines. Un contrôle a lieu toutes les 6 à 8 semaines, et le traitement dure généralement 8 à 15 mois selon la complexité.', 0],
  ['Traitements', 'Combien de temps dure un traitement ?', 'Cela dépend de la situation : 6 à 12 mois pour un traitement précoce chez l’enfant, 12 à 24 mois en général avec des bagues, 6 à 18 mois avec des aligneurs. La durée estimée vous est indiquée lors de la présentation du plan de traitement.', 0],
  ['Traitements', 'Qu’est-ce que la contention ?', 'Après le traitement, la contention maintient les dents en place : un fil collé invisible derrière les dents et/ou une gouttière à porter la nuit, avec un suivi annuel.', 0],
  ['Traitements', 'Je serre ou grince des dents la nuit : que faire ?', 'Il s’agit peut-être de bruxisme. Une gouttière de libération occlusale, fabriquée sur mesure et portée la nuit, protège l’émail et détend les muscles de la mâchoire. Un examen au cabinet permet de le confirmer.', 0],
  ['Pendant le traitement', 'Mon appareil est abîmé ou j’ai une douleur inhabituelle : que faire ?', APPAREIL_ANSWER, 1],
  ['Pendant le traitement', 'Comment se brosser les dents avec des bagues ?', 'Le Dr Wanono montre la technique de brossage adaptée aux bagues et aux aligneurs dans la vidéo « Brossage orthodontique », sur la page Vidéos & conseils.', 0],
];

const videoSeed = [
  ['a_F1uMbP8hs', 'On vient de me poser des bagues : tout ce que je dois savoir', 'Que faire les premiers jours après la pose des bagues ?', 'Les premiers jours après la pose, les bons gestes, la gestion de l’inconfort.', 'urgences', 10],
  ['iwyNQ-X6LPg', 'Brossage orthodontique', 'Comment se brosser les dents avec un appareil ?', 'La technique de brossage adaptée aux bagues et aux aligneurs, au quotidien.', 'videos', 20],
  ['d_lsU-omwqM', 'La radio panoramique', 'À quoi sert la radio panoramique du bilan ?', 'Ce que montre cet examen réalisé lors du bilan orthodontique.', 'parcours', 30],
  ['KfCspl_PUGQ', 'Des « bagues » sur des dents de lait !', 'Peut-on mettre un appareil sur des dents de lait ?', 'Pourquoi et quand on traite parfois avant l’arrivée des dents définitives.', 'precoce', 40],
  ['Pu6WdlkUeBQ', 'Correction d’une béance verticale — Dr Narcisa Telegat', 'Comment corrige-t-on une béance ?', 'Quand les dents du haut et du bas ne se touchent pas à la fermeture.', 'precoce', 50],
  ['MWKBfLOE3Ug', 'Canines en voie d’inclusion', 'Que faire quand une canine ne sort pas ?', 'Repérer et prendre en charge une canine qui reste bloquée dans l’os.', 'traitements', 60],
  ['EW-eoMv7Tvc', 'Diastème et supraclusion', 'Dents écartées, recouvrement trop important : comment les corriger ?', 'Deux situations fréquentes expliquées en images.', 'traitements', 70],
];

/** Cas ajoutés en v15 (visages : yeux masqués). */
const NEW_CASES = [
  { img: 'cas5', title: 'Adulte · alignement du sourire', text: 'Encombrement et dents décalées corrigés chez l’adulte : un sourire aligné et harmonieux.', active: 1 },
  { img: 'cas6', title: 'Adolescent · fermeture du diastème', text: 'Espace entre les incisives refermé et sourire harmonisé à l’adolescence.', active: 1 },
];

/** Cas ajoutés en v17 (photos intrabuccales, même patient : vue de face et vue de côté). */
const V17_CASES = [
  { img: 'cas7', title: 'Espaces et incisives avancées · vue de face', text: 'Espaces entre les dents et incisives du haut trop en avant, refermés et alignés ; le recouvrement des dents est corrigé.', active: 1 },
  { img: 'cas8', title: 'Espaces et incisives avancées · vue de côté', text: 'Le même traitement vu de côté : les incisives du haut reculent et l’engrènement des dents est rétabli. Un fil de contention protège le résultat.', active: 1 },
];

const caseSeed = [
  { img: 'cas1', title: 'Alignement complet', text: 'Encombrement des dents corrigé par un traitement orthodontique complet.', active: 1 },
  { img: 'cas2', title: 'Correction du sourire', text: 'Harmonisation de l’alignement et du sourire.', active: 1 },
  { img: 'cas4', title: 'Harmonisation', text: 'Fermeture des espaces et alignement des incisives.', active: 1 },
  { img: 'cas3', suffix: '-floute', title: 'Traitement adulte par aligneurs', text: 'Traitement adulte par aligneurs transparents.', active: 1 },
  ...NEW_CASES,
  ...V17_CASES,
];

async function seedImage(name, alt, map) {
  if (map[name] && getMedia(map[name])) return map[name];
  const file = path.join(SEED_DIR, `${name}.jpg`);
  if (!fs.existsSync(file)) return null;
  const m = await ingest(fs.readFileSync(file), { name, alt, user: 'import maquette' });
  map[name] = m.id;
  setSetting('seed_media', map, 'système');
  return m.id;
}

const DATA_VERSION = 17;
const CHECKLIST = [
  { id: 'horaires', label: 'Horaires confirmés par le cabinet (lundi 11h–18h30, mardi et vendredi 10h–19h30, mercredi 9h–13h30 / 14h30–19h30, fermé jeudi, samedi et dimanche).', done: true },
  { id: 'doctolib', label: 'Lien Doctolib confirmé (fiche « …Telegat et Wanono et Laura Benchabat »).', done: true },
  { id: 'code', label: 'Code d’entrée (2018) : à afficher publiquement ou non (masqué pour le moment).', done: false },
  { id: 'tarifs', label: 'Relire la grille d’honoraires et le texte sur les remboursements.', done: false },
  { id: 'faq', label: 'Relire les questions de la FAQ et cocher « réponse officielle » pour celles à citer mot pour mot.', done: false },
  { id: 'bios', label: 'Relire les biographies des praticiens (orthographe « Narcisa » / « Narcissa », diplômes).', done: false },
  { id: 'linguale', label: 'Orthodontie linguale : confirmer qu’elle est proposée au cabinet.', done: false },
  { id: 'mentions', label: 'Mentions légales : RPPS, Ordre, directeur de la publication.', done: false },
  { id: 'photos', label: 'Photos en basse définition à remplacer (scanner, aligneurs, avant/après 1 et 4, logo).', done: false },
  { id: 'premiere', label: 'Page « Préparer ma première consultation » : documents à apporter, présence d’un parent, déroulé.', done: false },
  { id: 'urgences', label: 'Page « Urgences & conseils » : consignes à valider par les praticiens (cire, fil, gouttière, contention, numéro 15).', done: false },
  { id: 'articles', label: '8 articles de blog proposés en brouillon (Blog) : à relire, corriger et publier progressivement (par exemple un toutes les deux semaines).', done: false },
  { id: 'blog', label: 'Article de blog d’exemple rédigé à partir des textes du cabinet : relire ou retirer.', done: false },
];

/**
 * Mises à jour des données d'une installation existante (ex. base déjà créée sur Render).
 * Ne remplace jamais un contenu modifié par le cabinet : seulement les valeurs encore identiques à l'ancienne valeur par défaut.
 */
function migrate() {
  const version = getSetting('data_version', 1);
  if (version >= 3 || !getSetting('practice')) return;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (version < 2) migrateV2(same);
  // v3 — nouvelle charte : mots mis en valeur dans les titres (*mot*), si le titre n'a pas été modifié
  for (const [pg, page] of Object.entries(pages)) {
    for (const [field, def] of Object.entries(page.sections)) {
      if (def.type !== 'text' || !String(def.default).includes('*')) continue;
      const key = `${pg}.${field}`;
      const row = db.prepare('SELECT published FROM blocks WHERE key = ?').get(key);
      const legacy = String(def.default).replace(/\*/g, '').replace('deux scanners, une imagerie dédiée', 'deux scanners intra-oraux, une imagerie dédiée');
      if (row && JSON.parse(row.published) === legacy) db.prepare('UPDATE blocks SET published = ? WHERE key = ?').run(S(def.default), key);
    }
  }
  setSetting('data_version', 3, 'mise à jour');
  console.log('[seed] Données mises à jour (version 3).');
}

function migrateV2(same) {

  // v2 — horaires confirmés, mentions officielles, cas n°3 publié, liste de validation
  const p = getSetting('practice');
  const OLD_HOURS = [['Lundi', '10h – 19h'], ['Mardi', '10h – 19h'], ['Mercredi', '10h – 19h'], ['Jeudi', 'Fermé'], ['Vendredi', '10h – 19h'], ['Samedi', 'Sur rendez-vous'], ['Dimanche', 'Fermé']];
  if (same(p.hours.map((h) => [h.day, h.text]), OLD_HOURS)) setSetting('practice', { ...p, hours: CONFIRMED_HOURS, hoursConfirmed: true }, 'mise à jour');

  const blockUpdates = [
    ['accueil.facts', [['Depuis 2004', 'à Montmorency'], ['2', 'orthodontistes exclusifs'], ['100 %', 'empreintes numériques'], ['24 h/24', 'prise de rendez-vous Doctolib']]],
    ['accueil.cabinet_text', 'Un environnement clinique pensé pour votre confort et la précision de chaque geste, au cœur de Montmorency : stérilisation certifiée, empreintes optiques sans pâte, salles de soins privatives.'],
    ['invisalign.facts', 'Port : environ 22 h sur 24\nChangement de gouttières : toutes les 2 semaines\nContrôles : toutes les 6 à 8 semaines\nDurée : 8 à 15 mois en général'],
  ];
  for (const [key, oldValue] of blockUpdates) {
    const row = db.prepare('SELECT published FROM blocks WHERE key = ?').get(key);
    const [pg, field] = key.split('.');
    if (row && pages[pg].sections[field] && same(JSON.parse(row.published), oldValue)) {
      db.prepare('UPDATE blocks SET published = ?, updated_at = datetime(\'now\'), updated_by = ? WHERE key = ?').run(S(pages[pg].sections[field].default), 'mise à jour', key);
    }
  }

  for (const r of db.prepare('SELECT id, published FROM faq').all()) {
    const d = JSON.parse(r.published || 'null');
    if (d && d.answer === 'Le samedi, le cabinet reçoit uniquement sur rendez-vous. Horaires complets : {{horaires}}') {
      db.prepare('UPDATE faq SET published = ? WHERE id = ?').run(S({ ...d, answer: SAMEDI_ANSWER }), r.id);
    }
  }

  for (const r of db.prepare('SELECT id, published FROM cases').all()) {
    const d = JSON.parse(r.published || 'null');
    if (d && d.title === 'Traitement adulte par aligneurs') {
      db.prepare('UPDATE cases SET active = 1, published = ? WHERE id = ?').run(S({ ...d, text: 'Traitement adulte par aligneurs transparents.' }), r.id);
    }
  }

  const done = new Map((getSetting('checklist', []) || []).map((c) => [c.id, c.done]));
  setSetting('checklist', CHECKLIST.map((c) => ({ ...c, done: c.done || !!done.get(c.id) })), 'mise à jour');
}

const OLD_PRIVACY = 'Vos questions sont transmises au service Groq pour générer une réponse ; elles ne sont pas conservées par le cabinet.';

/** v4 — yeux floutés sur le cas avant/après n°3 ; politique de confidentialité (journal des questions). */
async function migrateV4() {
  const version = getSetting('data_version', 1);
  if (version >= 4 || !getSetting('seeded_collections')) return;
  const map = getSetting('seed_media', {});
  for (const r of db.prepare('SELECT id, published, draft FROM cases').all()) {
    const d = JSON.parse(r.published || 'null');
    if (!d || d.title !== 'Traitement adulte par aligneurs') continue;
    const before = await seedImage('cas3-avant-floute', `${d.title} — avant traitement`, map);
    const after = await seedImage('cas3-apres-floute', `${d.title} — après traitement`, map);
    const old = [d.before, d.after];
    db.prepare('UPDATE cases SET published = ?, draft = NULL WHERE id = ?').run(S({ ...d, before, after }), r.id);
    // Les photos non floutées sont supprimées (fichiers et médiathèque)
    for (const id of old) {
      if (!id || id === before || id === after) continue;
      const m = getMedia(id);
      if (m) { removeMediaFiles(m); db.prepare('DELETE FROM media WHERE id = ?').run(id); }
    }
  }
  const row = db.prepare("SELECT published FROM blocks WHERE key = 'confidentialite.body'").get();
  if (row && JSON.parse(row.published).includes(OLD_PRIVACY)) {
    db.prepare("UPDATE blocks SET published = ? WHERE key = 'confidentialite.body'").run(S(pages.confidentialite.sections.body.default));
  }
  setSetting('data_version', Math.max(4, getSetting('data_version', 1)), 'mise à jour');
  console.log('[seed] Données mises à jour (version 4 : photos floutées, confidentialité).');
}

/** v5 — page Urgences & conseils : FAQ, vidéo, liste de validation. */
function migrateV5() {
  const version = getSetting('data_version', 1);
  if (version >= 5 || !getSetting('seeded_collections')) return;
  for (const r of db.prepare('SELECT id, published FROM faq').all()) {
    const d = JSON.parse(r.published || 'null');
    if (d && d.answer === APPAREIL_ANSWER_OLD) db.prepare('UPDATE faq SET published = ? WHERE id = ?').run(S({ ...d, answer: APPAREIL_ANSWER }), r.id);
  }
  db.prepare("UPDATE videos SET placement = 'urgences' WHERE youtube_id = 'a_F1uMbP8hs' AND placement = 'videos'").run();
  const list = getSetting('checklist', []) || [];
  if (!list.some((c) => c.id === 'urgences')) {
    const item = CHECKLIST.find((c) => c.id === 'urgences');
    const i = list.findIndex((c) => c.id === 'blog');
    list.splice(i >= 0 ? i : list.length, 0, item);
    setSetting('checklist', list, 'mise à jour');
  }
  setSetting('data_version', 5, 'mise à jour');
  console.log('[seed] Données mises à jour (version 5 : page Urgences & conseils).');
}

/** v6 — page Préparer ma première consultation : question de FAQ, liste de validation. */
function migrateV6() {
  const version = getSetting('data_version', 1);
  if (version >= 6 || !getSetting('seeded_collections')) return;
  const exists = db.prepare('SELECT published FROM faq').all().some((r) => (JSON.parse(r.published || 'null') || {}).question === 'Que dois-je apporter à la première consultation ?');
  if (!exists) {
    const row = db.prepare("SELECT MIN(sort) s FROM faq WHERE category = 'Première consultation'").get();
    db.prepare('INSERT INTO faq (category, sort, verbatim, published, updated_at, updated_by) VALUES (?,?,?,?,datetime(\'now\'),?)')
      .run('Première consultation', Math.max(1, (row?.s || 60) - 5), 0, S({ question: 'Que dois-je apporter à la première consultation ?', answer: BRING_ANSWER }), 'mise à jour');
  }
  const list = getSetting('checklist', []) || [];
  if (!list.some((c) => c.id === 'premiere')) {
    const i = list.findIndex((c) => c.id === 'urgences');
    list.splice(i >= 0 ? i : list.length, 0, CHECKLIST.find((c) => c.id === 'premiere'));
    setSetting('checklist', list, 'mise à jour');
  }
  setSetting('data_version', 6, 'mise à jour');
  console.log('[seed] Données mises à jour (version 6 : page Préparer ma première consultation).');
}

/** v7 — mesure d'audience : mention dans la politique de confidentialité. */
function migrateV7() {
  const version = getSetting('data_version', 1);
  if (version >= 7 || !getSetting('seeded_collections')) return;
  const OLD = "Ce site n'utilise pas de cookie publicitaire ni de mesure d'audience.";
  const NEW = "Ce site n'utilise aucun cookie. Une mesure d'audience anonyme, sans cookie ni adresse IP conservée, compte les pages vues et les clics utiles (prise de rendez-vous, appels, vidéos) ; ces compteurs agrégés sont conservés 25 mois et ne permettent pas de vous identifier. Elle est désactivée si votre navigateur envoie le signal « Do Not Track » ou « Global Privacy Control ».";
  for (const col of ['published', 'draft']) {
    const row = db.prepare(`SELECT ${col} v FROM blocks WHERE key = 'confidentialite.body'`).get();
    if (row && row.v && row.v.includes(OLD)) db.prepare(`UPDATE blocks SET ${col} = ? WHERE key = 'confidentialite.body'`).run(row.v.replace(OLD, NEW));
  }
  setSetting('data_version', 7, 'mise à jour');
  console.log('[seed] Données mises à jour (version 7 : mesure d’audience).');
}

/** Pages « Orthodontiste à <ville> » proposées en brouillon, créées une seule fois. */
async function seedVilles() {
  if (getSetting('seeded_villes_v1') || !getSetting('seeded_collections')) return;
  const map = getSetting('seed_media', {});
  let n = 0;
  for (const v of require('./villes')) {
    if (db.prepare('SELECT 1 FROM villes WHERE slug = ?').get(v.slug)) continue;
    const photo = await seedImage(v.photo[0], v.photo[1], map);
    db.prepare(`INSERT INTO villes (slug, status, draft, sort, updated_at, updated_by) VALUES (?, 'draft', ?, ?, datetime('now'), ?)`).run(v.slug, S({ ...v.data, photo: photo ? { id: photo, alt: v.photo[1] } : null }), v.sort, 'proposition (à relire)');
    n++;
  }
  setSetting('seeded_villes_v1', true, 'système');
  if (n) console.log(`[seed] ${n} page(s) « orthodontiste à … » proposées en brouillon.`);
}

/** Articles de blog proposés (brouillons à relire), créés une seule fois. */
async function seedArticles() {
  if (getSetting('seeded_articles_v1') || !getSetting('seeded_collections')) return;
  const map = getSetting('seed_media', {});
  const articles = require('./articles');
  let n = 0;
  for (const a of articles) {
    if (db.prepare('SELECT 1 FROM posts WHERE slug = ?').get(a.slug)) continue;
    const cover = await seedImage(a.cover[0], a.cover[1], map);
    db.prepare(`INSERT INTO posts (slug, status, draft, updated_at, updated_by) VALUES (?, 'draft', ?, datetime('now'), ?)`).run(a.slug, S({
      title: a.title, excerpt: a.excerpt, body: a.body, cover: cover ? { id: cover, alt: a.cover[1] } : null,
      seo_title: a.seo_title, seo_description: a.seo_description,
    }), 'proposition (à relire)');
    n++;
  }
  const list = getSetting('checklist', []) || [];
  if (!list.some((c) => c.id === 'articles')) {
    const i = list.findIndex((c) => c.id === 'blog');
    list.splice(i >= 0 ? i : list.length, 0, CHECKLIST.find((c) => c.id === 'articles'));
    setSetting('checklist', list, 'mise à jour');
  }
  setSetting('seeded_articles_v1', true, 'système');
  if (getSetting('data_version', 1) < 8) setSetting('data_version', 8, 'mise à jour');
  if (n) console.log(`[seed] ${n} article(s) de blog proposés en brouillon.`);
}

/** v9 — comptes Instagram et Facebook du cabinet. */
function migrateV9() {
  const version = getSetting('data_version', 1);
  if (version >= 9 || !getSetting('practice')) return;
  const p = getSetting('practice');
  setSetting('practice', { ...p, instagramUrl: p.instagramUrl || 'https://www.instagram.com/orthodontiemontmorency', facebookUrl: p.facebookUrl || 'https://www.facebook.com/profile.php?id=61590309714274' }, 'mise à jour');
  setSetting('data_version', 9, 'mise à jour');
  console.log('[seed] Données mises à jour (version 9 : Instagram et Facebook).');
}

/** v10 — confidentialité : conversation gardée dans l'onglet. */
function migrateV10() {
  const version = getSetting('data_version', 1);
  if (version >= 10 || !getSetting('seeded_collections')) return;
  const OLD = 'Vos questions sont transmises au service Groq pour générer une réponse. Elles sont';
  const NEW = 'Vos questions sont transmises au service Groq pour générer une réponse. Pour que vous puissiez continuer la conversation en changeant de page, elle est gardée dans votre navigateur, uniquement le temps de l’onglet ouvert (effacée à sa fermeture ou avec le bouton « Nouvelle conversation »). Elles sont';
  for (const col of ['published', 'draft']) {
    const row = db.prepare(`SELECT ${col} v FROM blocks WHERE key = 'confidentialite.body'`).get();
    if (row && row.v && row.v.includes(OLD) && !row.v.includes('le temps de l’onglet')) db.prepare(`UPDATE blocks SET ${col} = ? WHERE key = 'confidentialite.body'`).run(row.v.replace(OLD, NEW));
  }
  setSetting('data_version', 10, 'mise à jour');
  console.log('[seed] Données mises à jour (version 10 : conversation gardée dans l’onglet).');
}

/** v11 — accueil au format de la maquette : textes par défaut remplacés s'ils n'ont pas été modifiés. */
function migrateV11() {
  const version = getSetting('data_version', 1);
  if (version >= 11 || !getSetting('seeded_collections')) return;
  const OLD = require('./migrations-v11.json');
  for (const [field, oldValue] of Object.entries(OLD)) {
    const key = `accueil.${field}`;
    const row = db.prepare('SELECT published FROM blocks WHERE key = ?').get(key);
    if (row && S(JSON.parse(row.published)) === S(oldValue)) {
      db.prepare('UPDATE blocks SET published = ?, updated_at = datetime(\'now\'), updated_by = ? WHERE key = ?').run(S(pages.accueil.sections[field].default), 'mise à jour', key);
    }
  }
  setSetting('data_version', 11, 'mise à jour');
  console.log('[seed] Données mises à jour (version 11 : accueil au format de la maquette).');
}

/** v12 — Angel Aligner cité à côté de chaque mention d'Invisalign (textes par défaut seulement). */
function migrateV12() {
  const version = getSetting('data_version', 1);
  if (version >= 12 || !getSetting('seeded_collections')) return;
  const pairs = require('./migrations-v12');
  let n = 0;
  for (const [table, id] of [['blocks', 'key'], ['faq', 'id'], ['posts', 'id'], ['villes', 'id']]) {
    for (const col of ['published', 'draft']) {
      for (const row of db.prepare(`SELECT ${id} k, ${col} v FROM ${table} WHERE ${col} LIKE '%Invisalign%'`).all()) {
        let v = row.v;
        for (const [a, b] of pairs) if (!v.includes(b)) v = v.split(a).join(b);
        if (v !== row.v) { db.prepare(`UPDATE ${table} SET ${col} = ? WHERE ${id} = ?`).run(v, row.k); n++; }
      }
    }
  }
  setSetting('data_version', 12, 'mise à jour');
  console.log(`[seed] Données mises à jour (version 12 : Angel Aligner, ${n} contenu(s)).`);
}

/** v13 — bouton Doctolib : directement sur le choix du motif (spécialité Orthodontiste déjà sélectionnée). */
function migrateV13() {
  const version = getSetting('data_version', 1);
  if (version >= 13 || !getSetting('practice')) return;
  const p = getSetting('practice');
  if (p.doctolibUrl === DOCTOLIB_OLD) setSetting('practice', { ...p, doctolibUrl: DOCTOLIB }, 'mise à jour');
  setSetting('data_version', 13, 'mise à jour');
  console.log('[seed] Données mises à jour (version 13 : lien Doctolib vers le choix du motif).');
}

/** v14 — accueil : « depuis 23 ans » dans le titre, chiffre 23 ans (textes par défaut seulement). */
function migrateV14() {
  const version = getSetting('data_version', 1);
  if (version >= 14 || !getSetting('seeded_collections')) return;
  const OLD = {
    hero_title: 'Au service de votre sourire *et bien plus encore.*',
    hero_lead: "Drs Jérôme Wanono et Narcisa Telegat, orthodontistes exclusifs depuis plus de vingt ans. Une médecine du sourire d'exception, dans un cabinet entièrement numérique au cœur du Val-d'Oise.",
    hero_stats: [['25', 'ans', 'd’expérience'], ['2', '', 'praticiens exclusifs'], ['100', '%', 'cabinet numérique']],
  };
  for (const [field, oldValue] of Object.entries(OLD)) {
    for (const col of ['published', 'draft']) {
      const row = db.prepare(`SELECT ${col} v FROM blocks WHERE key = ?`).get(`accueil.${field}`);
      if (row && row.v && row.v === S(oldValue)) db.prepare(`UPDATE blocks SET ${col} = ? WHERE key = ?`).run(S(pages.accueil.sections[field].default), `accueil.${field}`);
    }
  }
  setSetting('data_version', 14, 'mise à jour');
  console.log('[seed] Données mises à jour (version 14 : accueil, 23 ans d’expérience).');
}

/** v15 — nouvelles photos (bruxisme, contention) si non modifiées, et deux nouveaux cas avant/après. */
async function migrateV15() {
  const version = getSetting('data_version', 1);
  if (version >= 15 || !getSetting('seeded_collections')) return;
  const map = getSetting('seed_media', {});
  const swaps = [['bruxisme.image', 'aligneurs'], ['traitements.card_image_6', 'traitement-bagues-sourire']];
  for (const [key, oldName] of swaps) {
    const row = db.prepare('SELECT published FROM blocks WHERE key = ?').get(key);
    const cur = row && JSON.parse(row.published || 'null');
    if (!cur || (map[oldName] && cur.id !== map[oldName])) continue;
    const [pg, field] = key.split('.');
    const def = pages[pg].sections[field];
    const id = await seedImage(def.seedImage, def.alt, map);
    if (id) db.prepare('UPDATE blocks SET published = ?, updated_at = datetime(\'now\'), updated_by = ? WHERE key = ?').run(S({ id, alt: def.alt }), 'mise à jour', key);
  }
  const titles = new Set(db.prepare('SELECT published FROM cases').all().map((r) => (JSON.parse(r.published || '{}') || {}).title));
  let sort = db.prepare('SELECT COALESCE(MAX(sort), 0) m FROM cases').get().m;
  for (const c of NEW_CASES) {
    if (titles.has(c.title)) continue;
    const before = await seedImage(`${c.img}-avant`, `${c.title} — avant traitement`, map);
    const after = await seedImage(`${c.img}-apres`, `${c.title} — après traitement`, map);
    db.prepare('INSERT INTO cases (sort, active, published, updated_at, updated_by) VALUES (?,?,?,datetime(\'now\'),?)').run(sort += 10, c.active, S({ title: c.title, text: c.text, before, after }), 'mise à jour');
  }
  setSetting('data_version', 15, 'mise à jour');
  console.log('[seed] Données mises à jour (version 15 : photos bruxisme et contention, deux cas avant/après).');
}

/** v16 — Traitements : carte « Bagues céramiques » fusionnée dans « Orthodontie adulte » (photo céramique) ; parcours : villes. */
function migrateV16() {
  const version = getSetting('data_version', 1);
  if (version >= 16 || !getSetting('seeded_collections')) return;
  const get = (key) => { const r = db.prepare('SELECT published FROM blocks WHERE key = ?').get(key); return r ? JSON.parse(r.published || 'null') : undefined; };
  const set = (key, v) => db.prepare('UPDATE blocks SET published = ?, updated_at = datetime(\'now\'), updated_by = ? WHERE key = ?').run(S(v), 'mise à jour', key);
  const cards = get('traitements.cards');
  const i = Array.isArray(cards) ? cards.findIndex((r) => r && r[0] === 'Bagues céramiques') : -1;
  if (i >= 0) {
    const ceramique = get(`traitements.card_image_${i + 1}`);
    const adulte = cards.findIndex((r) => r && r[0] === 'Orthodontie adulte');
    if (adulte >= 0) {
      if (cards[adulte][1] === 'Solutions discrètes pour retrouver un sourire harmonieux à tout âge.') cards[adulte][1] = pages.traitements.sections.cards.default.find((r) => r[0] === 'Orthodontie adulte')[1];
      if (ceramique) set(`traitements.card_image_${adulte + 1}`, ceramique);
    }
    // Les photos des cartes suivantes remontent d'un cran
    for (let k = i + 1; k < cards.length; k++) { const v = get(`traitements.card_image_${k + 1}`); if (v !== undefined) set(`traitements.card_image_${k}`, v); }
    cards.splice(i, 1);
    set('traitements.cards', cards);
  }
  const OLD_LEAD = 'Consultation, bilan 3D, plan de traitement : chaque étape est expliquée, et rien ne commence sans votre accord. Le cabinet accueille les patients de Montmorency, Enghien-les-Bains, Soisy-sous-Montmorency, Deuil-la-Barre et des environs.';
  if (get('parcours.hero_lead') === OLD_LEAD) set('parcours.hero_lead', pages.parcours.sections.hero_lead.default);
  setSetting('data_version', 16, 'mise à jour');
  console.log('[seed] Données mises à jour (version 16 : bagues métal ou céramique, villes du parcours).');
}

/** v17 — nouveau cas avant/après (vue de face et vue de côté). */
async function migrateV17() {
  const version = getSetting('data_version', 1);
  if (version >= 17 || !getSetting('seeded_collections')) return;
  const map = getSetting('seed_media', {});
  const titles = new Set(db.prepare('SELECT published FROM cases').all().map((r) => (JSON.parse(r.published || '{}') || {}).title));
  let sort = db.prepare('SELECT COALESCE(MAX(sort), 0) m FROM cases').get().m;
  for (const c of V17_CASES) {
    if (titles.has(c.title)) continue;
    const before = await seedImage(`${c.img}-avant`, `${c.title} — avant traitement`, map);
    const after = await seedImage(`${c.img}-apres`, `${c.title} — après traitement`, map);
    db.prepare('INSERT INTO cases (sort, active, published, updated_at, updated_by) VALUES (?,?,?,datetime(\'now\'),?)').run(sort += 10, c.active, S({ title: c.title, text: c.text, before, after }), 'mise à jour');
  }
  setSetting('data_version', 17, 'mise à jour');
  console.log('[seed] Données mises à jour (version 17 : nouveau cas avant/après).');
}

async function seed() {
  // Base neuve : tout est créé directement à la dernière version, les migrations n'ont pas à repasser.
  const fresh = !getSetting('seeded_collections') && !getSetting('data_version');
  migrate();
  migrateV9();
  migrateV10();
  migrateV11();
  migrateV12();
  migrateV13();
  migrateV14();
  await migrateV15();
  migrateV16();
  await migrateV17();
  await migrateV4();
  migrateV5();
  migrateV6();
  migrateV7();
  // Coordonnées
  if (!getSetting('practice')) setSetting('practice', defaultPractice, 'système');

  // Photos + blocs de contenu
  const map = getSetting('seed_media', {});
  for (const [pageKey, page] of Object.entries(pages)) {
    for (const [field, def] of Object.entries(page.sections)) {
      const key = `${pageKey}.${field}`;
      if (db.prepare('SELECT 1 FROM blocks WHERE key = ?').get(key)) continue;
      if (def.type === 'image') {
        const id = await seedImage(def.seedImage, def.alt, map);
        seedBlock(key, id ? { id, alt: def.alt } : null);
      } else {
        seedBlock(key, def.default);
      }
    }
  }

  if (!getSetting('seeded_collections')) {
    const insFaq = db.prepare('INSERT INTO faq (category, sort, verbatim, published, updated_at, updated_by) VALUES (?,?,?,?,datetime(\'now\'),?)');
    faqSeed.forEach(([cat, q, a, verbatim], i) => insFaq.run(cat, (i + 1) * 10, verbatim, S({ question: q, answer: a }), 'import maquette'));

    const insVid = db.prepare('INSERT INTO videos (youtube_id, title, question, summary, placement, sort) VALUES (?,?,?,?,?,?)');
    videoSeed.forEach((v) => insVid.run(...v));

    const insCase = db.prepare('INSERT INTO cases (sort, active, published, updated_at, updated_by) VALUES (?,?,?,datetime(\'now\'),?)');
    let i = 0;
    for (const c of caseSeed) {
      const before = await seedImage(`${c.img}-avant${c.suffix || ''}`, `${c.title} — avant traitement`, map);
      const after = await seedImage(`${c.img}-apres${c.suffix || ''}`, `${c.title} — après traitement`, map);
      insCase.run(++i * 10, c.active, S({ title: c.title, text: c.text, before, after }), 'import maquette');
    }

    const cover = await seedImage('soins-en-cours', 'Un enfant en rendez-vous de contrôle au cabinet', map);
    db.prepare(`INSERT INTO posts (slug, status, published, published_at, updated_at, updated_by) VALUES (?,?,?,?,datetime('now'),?)`).run(
      'faut-il-consulter-un-orthodontiste-des-7-ans', 'published', S({
        title: 'Faut-il consulter un orthodontiste dès 7 ans ?',
        excerpt: 'Un premier bilan vers 6–7 ans ne veut pas dire appareil. Ce que l’on vérifie, et pourquoi la plupart des enfants repartent avec un simple rendez-vous de contrôle.',
        body: `<p>Beaucoup de parents pensent que l'orthodontie ne concerne que les adolescents. Pourtant, un premier bilan est recommandé dès 6 ou 7 ans.</p><h2>Ce que l'on vérifie</h2><p>À cet âge, les premières dents définitives cohabitent avec les dents de lait. On regarde la croissance des mâchoires, l'occlusion, mais aussi la respiration et la déglutition.</p><h2>La plupart du temps : une simple surveillance</h2><p>Seuls 15 % environ des enfants vus à cet âge ont besoin d'un traitement immédiat. Pour les autres, on se revoit dans 6 à 12 mois.</p><h2>Quand traite-t-on tôt ?</h2><p>Pour corriger un décalage de croissance (comme un articulé croisé, souvent traité par <a href="/disjoncteur-maxillaire-enfant-montmorency">disjoncteur maxillaire</a>), une béance ou des incisives très avancées. Ces traitements interceptifs durent en général 6 à 12 mois.</p><p>Pour en savoir plus, consultez notre page <a href="/orthodontie-enfant-traitement-precoce-montmorency">traitement précoce de l'enfant</a>.</p>`,
        cover: cover ? { id: cover, alt: 'Un enfant en rendez-vous de contrôle au cabinet' } : null,
        seo_title: 'Faut-il consulter un orthodontiste dès 7 ans ? | Montmorency',
        seo_description: 'Premier bilan orthodontique vers 6–7 ans : ce que l’on vérifie et pourquoi la plupart des enfants n’ont besoin que d’une surveillance.',
      }), new Date().toISOString(), 'import maquette');

    const insRed = db.prepare('INSERT OR IGNORE INTO redirects (from_path, to_path, note) VALUES (?,?,?)');
    [['/index.html', '/'], ['/index.php', '/'], ['/accueil', '/'], ['/home', '/'], ['/faq', '/questions-frequentes'],
      ['/videos', '/videos-conseils-orthodontie'], ['/tarifs', '/honoraires-tarifs-orthodontie-montmorency'],
      ['/honoraires', '/honoraires-tarifs-orthodontie-montmorency'], ['/le-cabinet', '/cabinet-orthodontie-montmorency'],
      ['/cabinet', '/cabinet-orthodontie-montmorency'], ['/traitements', '/traitements-orthodontie-montmorency'],
      ['/invisalign', '/invisalign-aligneurs-invisibles-montmorency'], ['/acces', '/contact'], ['/plan-d-acces', '/contact']]
      .forEach(([f, t]) => insRed.run(f, t, 'URL courante'));

    setSetting('seeded_collections', true, 'système');
  }

  if (!getSetting('checklist')) setSetting('checklist', CHECKLIST, 'système');

  await seedArticles();
  await seedVilles();
  if (fresh || !getSetting('data_version')) setSetting('data_version', DATA_VERSION, 'système');

  await ensureAdmin();
}

async function ensureAdmin() {
  if (process.env.SEED_SKIP_ADMIN) return;
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count > 0) return;
  let email = config.adminEmail;
  let password = config.adminInitialPassword;
  if (!email || !password) {
    if (config.isProd) {
      console.warn('[seed] ADMIN_EMAIL / ADMIN_INITIAL_PASSWORD absents : aucun compte administrateur créé.');
      return;
    }
    email = 'admin@exemple.fr';
    password = 'motdepasse-local';
    console.log(`[seed] Compte local créé : ${email} / ${password}`);
  }
  db.prepare('INSERT INTO users (email, name, role, password_hash, must_change_password) VALUES (?,?,?,?,?)')
    .run(email, 'Administrateur', 'admin', bcrypt.hashSync(password, 11), config.isProd ? 1 : 0);
}

module.exports = { seed, defaultPractice, randomPassword: () => crypto.randomBytes(9).toString('base64url') };
