'use strict';
/**
 * Pages « Orthodontiste à <ville> » (référencement local).
 * Créées EN BROUILLON : chaque page a sa propre approche (sujet principal, FAQ, accès) pour ne pas
 * dupliquer le contenu d'une ville à l'autre. Les informations marquées « à vérifier » doivent être
 * confirmées par le cabinet avant publication (champ interne « Points à vérifier »).
 */

const WHY = [
  ['Orthodontistes exclusifs', 'Les Drs Wanono et Telegat ne pratiquent que l’orthodontie, depuis plus de vingt ans : aucun autre acte dentaire.'],
  ['Un seul praticien du début à la fin', 'Vous êtes suivi(e) par le même orthodontiste à chaque rendez-vous, de la première consultation à la contention.'],
  ['Empreintes 3D, sans pâte', 'Scanners intra-oraux iTero et MEDIT : empreinte optique rapide et simulation du résultat à l’écran.'],
  ['Bagues et aligneurs', 'Multi-attaches métal ou céramique, technique linguale, aligneurs Invisalign® et Angel Aligner : la technique est choisie après le bilan.'],
  ['Rendez-vous en ligne 24 h/24', 'Réservation sur Doctolib, ou par téléphone aux heures d’ouverture du secrétariat.'],
];

const QUIZ = [
  ['Vos dents (ou celles de votre enfant) se chevauchent-elles, ou certaines sont-elles en retrait ou en avant ?'],
  ['Les dents du haut et du bas se rejoignent-elles mal (avancée, décalage, dents qui ne se touchent pas devant) ?'],
  ['Votre enfant a-t-il 7 ans ou plus sans avoir encore vu d’orthodontiste ?'],
];

const SOURCES = (extra = []) => [
  ['Prendre rendez-vous sur Doctolib', '{{doctolib}}'],
  ['Itinéraires en transports en commun — Île-de-France Mobilités', 'https://www.iledefrance-mobilites.fr/'],
  ...extra,
];

module.exports = [
  {
    slug: 'orthodontiste-enghien-les-bains',
    sort: 1,
    data: {
      city: 'Enghien-les-Bains',
      title: 'Orthodontiste à *Enghien-les-Bains*',
      tldr: 'Cabinet d’orthodontie exclusive à Montmorency, à quelques minutes d’Enghien-les-Bains.\nBagues discrètes et aligneurs transparents pour les adultes, suivi complet des enfants et adolescents.\nUn seul praticien du début à la fin du traitement.\nRendez-vous en ligne 24 h/24 sur Doctolib.',
      intro: '<p>Vous habitez Enghien-les-Bains et cherchez un orthodontiste ? Notre cabinet, installé au 99 avenue Charles de Gaulle à Montmorency, est tout proche : beaucoup de nos patients viennent d’Enghien, que ce soit pour un premier bilan d’enfant ou pour un traitement adulte.</p><p>Les Drs Jérôme Wanono et Narcisa Telegat sont orthodontistes exclusifs : ils ne font que de l’orthodontie, et chaque patient garde le même praticien du premier rendez-vous à la fin du traitement.</p>',
      access: [
        ['Voiture', 'Rejoindre Montmorency par l’avenue de Paris puis l’avenue Charles de Gaulle. Entrée du cabinet par la rue des Sablons (bâtiment B).'],
        ['Train', 'Gare d’Enghien-les-Bains (Transilien ligne H), puis bus ou taxi jusqu’à Montmorency.'],
        ['Bus', 'Ligne 15-15 entre Enghien et Montmorency (arrêt le plus proche à confirmer sur le site d’Île-de-France Mobilités).'],
      ],
      focus_title: 'Adultes : un traitement *discret* compatible avec votre vie active',
      focus_text: '<p>Une grande partie de nos patients d’Enghien-les-Bains sont des adultes qui souhaitent corriger un chevauchement ou un décalage sans que leur appareil se remarque au travail.</p><ul><li><strong>Aligneurs transparents</strong> (Invisalign®, Angel Aligner) : amovibles, à porter environ 22 h sur 24.</li><li><strong>Bagues céramiques</strong> : fixes, de la couleur des dents.</li><li><strong>Technique linguale</strong> : les attaches sont collées sur la face interne des dents, invisibles de face.</li></ul><p>Le choix se fait après le bilan, en fonction de votre situation et de vos contraintes : nous vous expliquons les avantages et limites de chaque option avant toute décision.</p>',
      why: WHY,
      faq: [
        ['Le cabinet est-il loin d’Enghien-les-Bains ?', 'Non : Montmorency est la commune voisine. Le cabinet se trouve au 99 avenue Charles de Gaulle, entrée par la rue des Sablons (bâtiment B).'],
        ['Peut-on traiter un adulte de plus de 40 ans ?', 'Oui. Il n’y a pas d’âge limite en orthodontie tant que les dents et les gencives sont en bonne santé. Le bilan permet de le vérifier.'],
        ['Les aligneurs conviennent-ils à tout le monde ?', 'Ils conviennent à de nombreux cas, mais pas à tous. C’est le bilan orthodontique qui permet de dire si des aligneurs sont adaptés ou si des bagues seront plus efficaces.'],
        ['Comment prendre rendez-vous depuis Enghien ?', 'En ligne sur Doctolib, 24 h/24, ou par téléphone au {{telephone}} aux heures d’ouverture.'],
      ],
      quiz: QUIZ,
      pov_text: '',
      pov_author: 'wanono',
      author: 'wanono',
      doctolib_profile: '',
      sources: SOURCES([['Office de tourisme d’Enghien-les-Bains', 'https://www.ot-enghienlesbains.fr/']]),
      seo_title: 'Orthodontiste à Enghien-les-Bains | Cabinet Wanono & Telegat',
      seo_description: 'Orthodontiste exclusif tout près d’Enghien-les-Bains : bagues discrètes, aligneurs transparents, enfants et adultes. Rendez-vous en ligne sur Doctolib.',
      verify: 'Ligne de bus 15-15 entre Enghien et Montmorency : numéro et arrêt le plus proche du cabinet.\nItinéraire voiture (avenue de Paris) à confirmer.\nAdresse du site de l’office de tourisme.\nPhoto de la façade ou de l’entrée du cabinet (à ajouter).\nLien vers le profil Doctolib du praticien auteur.\n« Mon point de vue » : texte à rédiger par le praticien.',
    },
    photo: ['salle-attente', 'Salle d’attente du cabinet d’orthodontie de Montmorency'],
  },
  {
    slug: 'orthodontiste-soisy-sous-montmorency',
    sort: 2,
    data: {
      city: 'Soisy-sous-Montmorency',
      title: 'Orthodontiste près de *Soisy-sous-Montmorency*',
      tldr: 'Cabinet d’orthodontie exclusive à Montmorency, commune voisine de Soisy.\nPremier bilan conseillé dès 7 ans pour repérer tôt un problème de croissance.\nTraitements précoces, bagues et aligneurs pour les enfants et les adolescents.\nRendez-vous en ligne 24 h/24 sur Doctolib.',
      intro: '<p>Pour les familles de Soisy-sous-Montmorency, notre cabinet est à deux pas : il se trouve au 99 avenue Charles de Gaulle à Montmorency, entrée par la rue des Sablons.</p><p>Nous recevons beaucoup d’enfants et d’adolescents de Soisy, souvent adressés par leur dentiste après un contrôle. Les Drs Wanono et Telegat, orthodontistes exclusifs, assurent eux-mêmes le suivi de chaque patient du début à la fin.</p>',
      access: [
        ['Voiture', 'Montmorency est limitrophe de Soisy : rejoindre l’avenue Charles de Gaulle, entrée du cabinet par la rue des Sablons (bâtiment B).'],
        ['Bus', 'Plusieurs lignes desservent Montmorency depuis Soisy : vérifiez l’itinéraire le plus direct sur le site d’Île-de-France Mobilités.'],
        ['À pied / vélo', 'Selon votre quartier, le cabinet peut être accessible à pied ou à vélo.'],
      ],
      focus_title: 'Enfants : pourquoi un *premier bilan* vers 7 ans ?',
      focus_text: '<p>Vers 7 ans, les premières dents définitives sont en place et la croissance des mâchoires est encore en cours. C’est le bon moment pour repérer :</p><ul><li>un manque de place important pour les dents définitives ;</li><li>un décalage entre la mâchoire du haut et celle du bas ;</li><li>une habitude qui déforme les dents (succion du pouce, langue entre les dents).</li></ul><p>Dans la plupart des cas, ce bilan conclut qu’il suffit de surveiller. Quand un traitement précoce est utile, il permet souvent de simplifier ou de raccourcir le traitement à l’adolescence.</p>',
      why: WHY,
      faq: [
        ['À quel âge consulter un orthodontiste pour mon enfant ?', 'Un premier bilan est conseillé vers 7 ans, ou plus tôt si votre dentiste remarque un problème. Il ne débouche pas forcément sur un traitement.'],
        ['Mon enfant a encore des dents de lait : est-ce trop tôt ?', 'Non. Certains problèmes de croissance se traitent justement pendant la phase des dents de lait et des premières dents définitives.'],
        ['Faut-il une ordonnance du dentiste ?', 'Non, vous pouvez prendre rendez-vous directement. Le courrier de votre dentiste est le bienvenu s’il en a fait un.'],
        ['Le traitement est-il remboursé pour un enfant ?', 'Un traitement commencé avant 16 ans peut être pris en charge en partie par l’Assurance Maladie, après accord préalable. Le devis remis après le bilan précise le reste à charge.'],
      ],
      quiz: QUIZ,
      pov_text: '',
      pov_author: 'telegat',
      author: 'telegat',
      doctolib_profile: '',
      sources: SOURCES([['Orthodontie : remboursements — Assurance Maladie (ameli.fr)', 'https://www.ameli.fr/']]),
      seo_title: 'Orthodontiste près de Soisy-sous-Montmorency | Enfants & ados',
      seo_description: 'Orthodontiste exclusif à Montmorency, voisin de Soisy : bilan dès 7 ans, traitements précoces, bagues et aligneurs pour enfants et ados.',
      verify: 'Lignes de bus Soisy → Montmorency.\nConditions de prise en charge Assurance Maladie (avant 16 ans) à relire.\nPhoto de la façade ou de l’entrée du cabinet (à ajouter).\nLien vers le profil Doctolib du praticien auteur.\n« Mon point de vue » : texte à rédiger par le praticien.',
    },
    photo: ['salle-soins', 'Salle de soins du cabinet d’orthodontie de Montmorency'],
  },
  {
    slug: 'orthodontiste-deuil-la-barre',
    sort: 3,
    data: {
      city: 'Deuil-la-Barre',
      title: 'Orthodontiste près de *Deuil-la-Barre*',
      tldr: 'Cabinet d’orthodontie exclusive à Montmorency, tout proche de Deuil-la-Barre.\nAdolescents : bagues métal ou céramique, aligneurs adaptés aux ados.\nUne page de conseils et un numéro à appeler si l’appareil se décolle ou blesse.\nRendez-vous en ligne 24 h/24 sur Doctolib.',
      intro: '<p>Vous habitez Deuil-la-Barre ? Le cabinet des Drs Wanono et Telegat se trouve à Montmorency, au 99 avenue Charles de Gaulle (entrée rue des Sablons, bâtiment B).</p><p>Une grande partie de nos patients sont des adolescents : nous organisons les rendez-vous de contrôle pour qu’ils perturbent le moins possible la scolarité, et nous expliquons à chaque étape ce qui se passe et pourquoi.</p>',
      access: [
        ['Voiture', 'Rejoindre Montmorency puis l’avenue Charles de Gaulle ; entrée du cabinet par la rue des Sablons (bâtiment B).'],
        ['Train + bus', 'Gares de Deuil-la-Barre sur la ligne H, puis correspondance bus vers Montmorency : itinéraire à vérifier sur le site d’Île-de-France Mobilités.'],
      ],
      focus_title: 'Ados : bagues ou *aligneurs* ?',
      focus_text: '<p>À l’adolescence, les deux options sont possibles ; le choix dépend du problème à corriger et de la motivation de l’adolescent.</p><ul><li><strong>Bagues (multi-attaches)</strong> : fixes, elles agissent en permanence ; elles existent en métal ou en céramique, plus discrète.</li><li><strong>Aligneurs</strong> : transparents et amovibles, ils demandent d’être portés environ 22 h sur 24. Ils conviennent aux adolescents réguliers dans leur port.</li></ul><p>En cas de souci avec l’appareil (bague décollée, fil qui pique), notre page <a href="/urgences-appareil-orthodontique">Urgences & conseils</a> indique quoi faire en attendant le rendez-vous.</p>',
      why: WHY,
      faq: [
        ['Combien de temps dure un traitement chez l’adolescent ?', 'En général de 12 à 24 mois avec des bagues, selon le cas. La durée prévue vous est donnée après le bilan.'],
        ['Les rendez-vous de contrôle sont-ils fréquents ?', 'Toutes les 6 à 8 semaines environ pendant le traitement actif. Ils sont courts.'],
        ['Que faire si une bague se décolle ?', 'Ce n’est généralement pas une urgence. Appelez le cabinet au {{telephone}} pour avancer un rendez-vous si besoin, et consultez notre page Urgences & conseils.'],
        ['Mon ado peut-il faire du sport avec un appareil ?', 'Oui. Pour les sports de contact, une protection adaptée est recommandée : parlez-en lors d’un rendez-vous.'],
      ],
      quiz: QUIZ,
      pov_text: '',
      pov_author: 'wanono',
      author: 'wanono',
      doctolib_profile: '',
      sources: SOURCES(),
      seo_title: 'Orthodontiste près de Deuil-la-Barre | Bagues & aligneurs ados',
      seo_description: 'Orthodontiste exclusif à Montmorency, à côté de Deuil-la-Barre : bagues métal ou céramique, aligneurs pour ados, conseils si l’appareil se décolle.',
      verify: 'Nom des gares de Deuil-la-Barre et correspondance bus vers Montmorency.\nDurées et fréquence des contrôles à confirmer.\nPhoto de la façade ou de l’entrée du cabinet (à ajouter).\nLien vers le profil Doctolib du praticien auteur.\n« Mon point de vue » : texte à rédiger par le praticien.',
    },
    photo: ['traitement-bagues-sourire', 'Sourire avec des bagues orthodontiques'],
  },
  {
    slug: 'orthodontiste-saint-gratien',
    sort: 4,
    data: {
      city: 'Saint-Gratien',
      title: 'Orthodontiste près de *Saint-Gratien*',
      tldr: 'Cabinet d’orthodontie exclusive à Montmorency, accessible depuis Saint-Gratien.\nAdultes : alignement avant une prothèse ou un implant, en lien avec votre dentiste.\nContention et suivi pour que le résultat dure.\nRendez-vous en ligne 24 h/24 sur Doctolib.',
      intro: '<p>Les patients de Saint-Gratien rejoignent facilement notre cabinet de Montmorency, au 99 avenue Charles de Gaulle (entrée rue des Sablons, bâtiment B).</p><p>Nous travaillons souvent en lien avec les dentistes du secteur : certains adultes nous sont adressés pour aligner leurs dents avant la pose d’une couronne, d’un bridge ou d’un implant.</p>',
      access: [
        ['Voiture', 'Rejoindre Montmorency puis l’avenue Charles de Gaulle ; entrée du cabinet par la rue des Sablons (bâtiment B).'],
        ['Transports', 'Itinéraire en train et bus à préparer sur le site d’Île-de-France Mobilités.'],
      ],
      focus_title: 'Orthodontie *pré-prothétique* et contention',
      focus_text: '<p>Avant une prothèse ou un implant, il faut parfois redresser une dent penchée, refermer ou ouvrir un espace. Un traitement orthodontique court permet alors à votre dentiste de travailler dans de meilleures conditions.</p><p>Quel que soit le traitement, la <strong>contention</strong> est l’étape qui protège le résultat : un fil collé derrière les dents et/ou une gouttière à porter la nuit, avec un suivi régulier.</p>',
      why: WHY,
      faq: [
        ['Mon dentiste m’a conseillé un orthodontiste avant un implant : pourquoi ?', 'Pour placer les dents voisines au bon endroit avant la pose. Nous échangeons avec votre dentiste pour coordonner le calendrier.'],
        ['La contention est-elle obligatoire ?', 'Elle est fortement recommandée : sans contention, les dents ont tendance à bouger à nouveau.'],
        ['Peut-on reprendre un traitement fait il y a longtemps ?', 'Oui, une récidive se traite souvent bien, parfois avec des aligneurs. Le bilan permet de le dire.'],
        ['Comment prendre rendez-vous ?', 'En ligne sur Doctolib, 24 h/24, ou par téléphone au {{telephone}}.'],
      ],
      quiz: QUIZ,
      pov_text: '',
      pov_author: 'telegat',
      author: 'telegat',
      doctolib_profile: '',
      sources: SOURCES(),
      seo_title: 'Orthodontiste près de Saint-Gratien | Adultes, implants, contention',
      seo_description: 'Orthodontiste exclusif à Montmorency pour les patients de Saint-Gratien : orthodontie adulte, préparation à un implant, contention et suivi.',
      verify: 'Itinéraire transports Saint-Gratien → Montmorency.\nPhoto de la façade ou de l’entrée du cabinet (à ajouter).\nLien vers le profil Doctolib du praticien auteur.\n« Mon point de vue » : texte à rédiger par le praticien.',
    },
    photo: ['traitement-aligneur-main', 'Aligneur orthodontique transparent'],
  },
];
module.exports.WHY = WHY;
module.exports.QUIZ = QUIZ;
