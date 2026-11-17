'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const config = require('./config');
const { db, S, getSetting, setSetting, seedBlock } = require('./db');
const { ingest, getMedia } = require('./media');
const { pages } = require('./content');

const SEED_DIR = path.join(__dirname, '..', 'seed', 'images');

const DOCTOLIB = 'https://www.doctolib.fr/cabinet-dentaire/montmorency/cabinet-des-docteurs-narcisa-telegat-et-jerome-wanono-et-laura-benchabat/booking?profile_skipped=true';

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
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=99+avenue+Charles+de+Gaulle+95160+Montmorency',
  lat: '48.977373',
  lng: '2.313908',
  hours: [
    { day: 'Lundi', text: '10h – 19h' },
    { day: 'Mardi', text: '10h – 19h' },
    { day: 'Mercredi', text: '10h – 19h' },
    { day: 'Jeudi', text: 'Fermé' },
    { day: 'Vendredi', text: '10h – 19h' },
    { day: 'Samedi', text: 'Sur rendez-vous' },
    { day: 'Dimanche', text: 'Fermé' },
  ],
  hoursNote: 'Prise de rendez-vous en ligne 24 h/24 sur Doctolib.',
  hoursConfirmed: false,
};

const faqSeed = [
  ['Rendez-vous & accès', 'Comment prendre rendez-vous ?', 'Le plus simple est de réserver en ligne sur Doctolib, à toute heure : {{doctolib}}. Vous pouvez aussi appeler le secrétariat au {{telephone}} pendant les horaires d’ouverture.', 1],
  ['Rendez-vous & accès', 'Quels sont les horaires du cabinet ?', 'Le cabinet est ouvert : {{horaires}}', 1],
  ['Rendez-vous & accès', 'Où se trouve le cabinet et comment y accéder ?', 'Le cabinet se trouve au {{adresse}}. {{acces}}', 1],
  ['Rendez-vous & accès', 'Le cabinet est-il ouvert le samedi ?', 'Le samedi, le cabinet reçoit uniquement sur rendez-vous. Horaires complets : {{horaires}}', 0],
  ['Première consultation', 'Comment se passe la première consultation ?', 'La consultation initiale dure en général 15 à 20 minutes. Le praticien écoute votre demande, examine les dents, les mâchoires et le visage, puis indique si un traitement est nécessaire et à quel moment. S’il est trop tôt, notamment chez l’enfant, une surveillance est proposée tous les 6, 9 ou 12 mois.', 0],
  ['Première consultation', 'Combien coûte la première consultation ?', 'La première consultation est à 23 €. Le bilan orthodontique complet (empreintes 3D, radiographies, plan de traitement) est à 180 €.', 1],
  ['Première consultation', 'Que comprend le bilan orthodontique ?', 'Le bilan comprend des empreintes numériques réalisées avec une caméra 3D (sans pâte), une radiographie panoramique et une téléradiographie de profil, ainsi que des photos des dents et du visage. L’orthodontiste analyse ensuite ces données et vous présente ses conclusions et un devis lors d’un rendez-vous dédié.', 0],
  ['Enfants', 'À quel âge faut-il faire consulter son enfant ?', 'Un premier bilan est recommandé dès 6 ou 7 ans. Seuls 15 % environ des enfants vus à cet âge ont besoin d’un traitement immédiat ; pour les autres, une simple surveillance suffit.', 0],
  ['Enfants', 'Mon enfant aura-t-il forcément un appareil ?', 'Non. Consulter tôt ne signifie pas repartir avec un appareil : c’est d’abord un bilan de croissance. Dans la grande majorité des cas, on se revoit simplement pour un contrôle.', 0],
  ['Enfants', 'Qu’est-ce qu’un disjoncteur maxillaire ?', 'C’est un appareil qui élargit un palais trop étroit, par exemple en cas d’articulé croisé. Il est le plus efficace vers 7 à 9 ans, quand la suture du palais n’est pas encore soudée. Au cabinet, il est conçu sur mesure à partir d’une empreinte numérique.', 0],
  ['Tarifs & remboursements', 'Les traitements sont-ils remboursés ?', 'Avant 16 ans, les traitements sont pris en charge en partie par l’Assurance maladie, sur accord préalable. Après 16 ans, ils ne sont pas remboursés par l’Assurance maladie, mais de nombreuses mutuelles proposent un forfait. Un devis détaillé vous est remis pour votre mutuelle.', 1],
  ['Tarifs & remboursements', 'Quels sont les tarifs des traitements ?', 'À titre indicatif : semestre de traitement enfant à partir de 750 €, semestre adulte à partir de 950 €, traitement Invisalign complet de 3 500 € à 6 500 € selon la complexité, contention à partir de 350 €. Un devis personnalisé est remis après le bilan.', 1],
  ['Traitements', 'Quels traitements propose le cabinet ?', 'Le cabinet pratique exclusivement l’orthodontie, pour les enfants, les adolescents et les adultes : bagues métal ou céramique, aligneurs transparents Invisalign et Angel Aligner, traitements précoces dont le disjoncteur maxillaire, gouttières de libération occlusale pour le bruxisme, et contention. Une collaboration avec un kinésithérapeute maxillo-facial est possible.', 0],
  ['Traitements', 'Bagues ou aligneurs : quelle différence ?', 'Les bagues (métal ou céramique) sont collées sur les dents et permettent un contrôle très précis, y compris dans les cas complexes ou avec extractions. Les aligneurs sont des gouttières transparentes amovibles, plus discrètes, à porter environ 22 heures par jour. Le choix se fait après le bilan, selon votre situation.', 0],
  ['Traitements', 'Combien de temps faut-il porter des aligneurs ?', 'Chaque jeu d’aligneurs se porte environ 22 heures sur 24, pendant deux semaines. Un contrôle a lieu toutes les 6 à 8 semaines, et le traitement dure généralement 8 à 15 mois selon la complexité.', 0],
  ['Traitements', 'Combien de temps dure un traitement ?', 'Cela dépend de la situation : 6 à 12 mois pour un traitement précoce chez l’enfant, 12 à 24 mois en général avec des bagues, 6 à 18 mois avec des aligneurs. La durée estimée vous est indiquée lors de la présentation du plan de traitement.', 0],
  ['Traitements', 'Qu’est-ce que la contention ?', 'Après le traitement, la contention maintient les dents en place : un fil collé invisible derrière les dents et/ou une gouttière à porter la nuit, avec un suivi annuel.', 0],
  ['Traitements', 'Je serre ou grince des dents la nuit : que faire ?', 'Il s’agit peut-être de bruxisme. Une gouttière de libération occlusale, fabriquée sur mesure et portée la nuit, protège l’émail et détend les muscles de la mâchoire. Un examen au cabinet permet de le confirmer.', 0],
  ['Pendant le traitement', 'Mon appareil est abîmé ou j’ai une douleur inhabituelle : que faire ?', 'Appelez le cabinet au {{telephone}} : le secrétariat vous indiquera la marche à suivre et, si besoin, un rendez-vous. L’assistant en ligne ne peut pas donner d’avis sur votre situation.', 1],
  ['Pendant le traitement', 'Comment se brosser les dents avec des bagues ?', 'Le Dr Wanono montre la technique de brossage adaptée aux bagues et aux aligneurs dans la vidéo « Brossage orthodontique », sur la page Vidéos & conseils.', 0],
];

const videoSeed = [
  ['a_F1uMbP8hs', 'On vient de me poser des bagues : tout ce que je dois savoir', 'Que faire les premiers jours après la pose des bagues ?', 'Les premiers jours après la pose, les bons gestes, la gestion de l’inconfort.', 'videos', 10],
  ['iwyNQ-X6LPg', 'Brossage orthodontique', 'Comment se brosser les dents avec un appareil ?', 'La technique de brossage adaptée aux bagues et aux aligneurs, au quotidien.', 'videos', 20],
  ['d_lsU-omwqM', 'La radio panoramique', 'À quoi sert la radio panoramique du bilan ?', 'Ce que montre cet examen réalisé lors du bilan orthodontique.', 'parcours', 30],
  ['KfCspl_PUGQ', 'Des « bagues » sur des dents de lait !', 'Peut-on mettre un appareil sur des dents de lait ?', 'Pourquoi et quand on traite parfois avant l’arrivée des dents définitives.', 'precoce', 40],
  ['Pu6WdlkUeBQ', 'Correction d’une béance verticale — Dr Narcisa Telegat', 'Comment corrige-t-on une béance ?', 'Quand les dents du haut et du bas ne se touchent pas à la fermeture.', 'precoce', 50],
  ['MWKBfLOE3Ug', 'Canines en voie d’inclusion', 'Que faire quand une canine ne sort pas ?', 'Repérer et prendre en charge une canine qui reste bloquée dans l’os.', 'traitements', 60],
  ['EW-eoMv7Tvc', 'Diastème et supraclusion', 'Dents écartées, recouvrement trop important : comment les corriger ?', 'Deux situations fréquentes expliquées en images.', 'traitements', 70],
];

const caseSeed = [
  { img: 'cas1', title: 'Alignement complet', text: 'Encombrement des dents corrigé par un traitement orthodontique complet.', active: 1 },
  { img: 'cas2', title: 'Correction du sourire', text: 'Harmonisation de l’alignement et du sourire.', active: 1 },
  { img: 'cas4', title: 'Harmonisation', text: 'Fermeture des espaces et alignement des incisives.', active: 1 },
  { img: 'cas3', title: 'Traitement adulte par aligneurs', text: 'Traitement adulte par aligneurs transparents. Visage reconnaissable : publication soumise à l’accord écrit du patient.', active: 0 },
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

async function seed() {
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
      const before = await seedImage(`${c.img}-avant`, `${c.title} — avant traitement`, map);
      const after = await seedImage(`${c.img}-apres`, `${c.title} — après traitement`, map);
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

  if (!getSetting('checklist')) {
    setSetting('checklist', [
      { id: 'horaires', label: 'Horaires : la maquette indique « lundi à vendredi » dans l’en-tête, une fermeture le jeudi dans le pied de page, 10h–19h en en-tête et 9h–19h sur la page Contact.', done: false },
      { id: 'doctolib', label: 'Lien Doctolib : l’ancien lien redirige vers une fiche « cabinet des docteurs Narcisa Telegat et Jérôme Wanono et Laura Benchabat ». Confirmer le lien à utiliser.', done: false },
      { id: 'code', label: 'Code d’entrée (2018) : à afficher publiquement ou non (masqué par défaut).', done: false },
      { id: 'tarifs', label: 'Grille d’honoraires et texte sur les remboursements.', done: false },
      { id: 'faq', label: 'Relire les 20 questions de la FAQ et cocher « réponse officielle » pour celles à citer mot pour mot.', done: false },
      { id: 'avantapres', label: 'Avant/après : accord écrit des patients ; le cas « Traitement adulte par aligneurs » (visage reconnaissable) est masqué.', done: false },
      { id: 'bios', label: 'Biographies et titres des praticiens (orthographe « Narcisa », diplômes, « Invisalign Diamond Provider » non repris).', done: false },
      { id: 'linguale', label: 'Orthodontie linguale : confirmer qu’elle est proposée au cabinet.', done: false },
      { id: 'mentions', label: 'Mentions légales : RPPS, Ordre, directeur de la publication.', done: false },
      { id: 'photos', label: 'Photos en basse définition à remplacer (scanner, aligneurs, avant/après, logo).', done: false },
      { id: 'blog', label: 'Article de blog d’exemple rédigé à partir des textes du cabinet : relire ou retirer.', done: false },
    ], 'système');
  }

  await ensureAdmin();
}

async function ensureAdmin() {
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
