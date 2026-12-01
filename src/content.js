'use strict';
/**
 * Schéma des contenus modifiables par le cabinet.
 * Chaque page déclare ses sections (champs) avec leur valeur initiale, reprise de la maquette Wix.
 * Types : text, textarea, rich (HTML simple), image (photo de la médiathèque), rows (tableau de lignes).
 * Les textes peuvent contenir {{telephone}}, {{adresse}}, {{horaires}}, {{doctolib}} : remplacés par les coordonnées.
 */

const TITLE_HELP = 'Astuce : entourez un ou deux mots d’astérisques (*comme ceci*) pour les mettre en valeur.';
const T = (label, def, help) => ({ type: 'text', label, default: def, help: help || (/titre/i.test(label) ? TITLE_HELP : undefined) });
const A = (label, def, help) => ({ type: 'textarea', label, default: def, help });
const R = (label, def, help) => ({ type: 'rich', label, default: def, help });
const I = (label, seedImage, alt, help) => ({ type: 'image', label, seedImage, alt, help });
const ROWS = (label, columns, def, help, opts = {}) => ({ type: 'rows', label, columns, default: def, help, long: opts.long || [] });

const TREATMENT_FACTS_HELP = 'Une information par ligne, sous la forme « Intitulé : valeur ».';

const pages = {
  accueil: {
    path: '/',
    title: 'Accueil',
    seo: {
      title: 'Orthodontiste à Montmorency (95) | Cabinet Wanono & Telegat',
      description: "Cabinet d'orthodontie exclusive à Montmorency (Val-d'Oise) : orthodontie enfant, adolescent et adulte, bagues, Invisalign et Angel Aligner. Rendez-vous en ligne sur Doctolib.",
    },
    sections: {
      // --- Hero
      hero_title: T('Titre principal', 'Au service de votre sourire depuis 23 ans, *et bien plus encore.*', 'Les mots entre *astérisques* s’affichent en italique doré, sur une nouvelle ligne.'),
      hero_lead: A('Texte d’introduction', "Drs Jérôme Wanono et Narcisa Telegat, orthodontistes exclusifs. Une médecine du sourire d'exception, dans un cabinet entièrement numérique au cœur du Val-d'Oise."),
      hero_image: I('Photo principale', 'bureau-consultation', 'Bureau de consultation du cabinet, une praticienne échange avec une patiente'),
      hero_background: I('Photo de fond (floutée)', 'salle-soins', 'Salle de soins du cabinet'),
      hero_badge: T('Pastille sur la photo', 'RDV Doctolib disponible'),
      hero_card: T('Encadré sur la photo', '+ de 10 000 sourires accompagnés depuis 2004'),
      hero_stats: ROWS('Chiffres sous le titre', ['Chiffre', 'Unité (en doré)', 'Libellé'], [
        ['23', 'ans', 'd’expérience'],
        ['2', '', 'praticiens exclusifs'],
        ['100', '%', 'cabinet numérique'],
      ]),
      band: ROWS('Bandeau bleu marine (4 repères)', ['Titre', 'Sous-titre'], [
        ['Invisalign® & Angel', 'Diamond Provider Invisalign®'],
        ['iTero 5D · MEDIT', 'Scanners intra-oraux'],
        ['ISO 9001', 'Stérilisation Getinge et W&H'],
        ['Doctolib', 'Réservation 24 h/24'],
      ]),
      // --- Choisissez votre sujet
      sujets_kicker: T('Accroche « Nos prises en charge »', 'Nos prises en charge'),
      sujets_title: T('Titre « Choisissez votre sujet »', 'Choisissez votre *sujet*.'),
      sujets: ROWS('Les 4 sujets (photo associée ci-dessous, dans l’ordre)', ['Titre', 'Sous-titre', 'Lien (adresse de la page)'], [
        ['Bagues', 'Enfant & adolescent', '/orthodontie-enfant-traitement-precoce-montmorency'],
        ['Bagues adultes', 'Discrètes & efficaces', '/traitements-orthodontie-montmorency'],
        ['Invisalign & Angel', 'Aligneurs invisibles', '/invisalign-aligneurs-invisibles-montmorency'],
        ['Bruxisme', 'Gouttière de libération occlusale', '/bruxisme-gouttiere-occlusale-montmorency'],
      ]),
      sujet_image_1: I('Sujet 1 — photo', 'sujet-bagues-ado', 'Adolescente souriante avec des bagues'),
      sujet_image_2: I('Sujet 2 — photo', 'sujet-bagues-adulte', 'Femme adulte souriante avec un appareil'),
      sujet_image_3: I('Sujet 3 — photo', 'sujet-invisalign', 'Homme souriant, traitement par aligneurs'),
      sujet_image_4: I('Sujet 4 — photo', 'sujet-bruxisme', 'Homme endormi, bruxisme nocturne'),
      // --- Notre métier
      metier_kicker: T('Accroche « Notre métier »', 'Notre métier'),
      metier_title: T('Titre « Notre métier »', "L'orthodontie dans toute sa *précision* — bagues, aligneurs, technologies 3D."),
      metier_text: R('Texte « Notre métier »', "<p>Nous sommes <strong>orthodontistes exclusifs</strong> : aucun autre acte dentaire. Notre seule mission, aligner les dents et harmoniser les sourires, avec les protocoles cliniques les plus avancés.</p>"),
      metier_cards: ROWS('Les 3 cartes « Notre métier » (photo associée ci-dessous)', ['Accroche', 'Titre', 'Texte', 'Lien'], [
        ['Bagues', 'Multibague céramique & métal', 'L’orthodontie de référence pour enfants, ados et adultes : précision biomécanique sur chaque dent.', '/traitements-orthodontie-montmorency'],
        ['Aligneurs', 'Invisalign® & Angel Aligner', 'Gouttières transparentes amovibles, conçues sur mesure à partir de votre empreinte 3D.', '/invisalign-aligneurs-invisibles-montmorency'],
        ['Numérique', 'Scanners 3D iTero et MEDIT', 'Empreinte optique haute définition, simulation immédiate de votre futur sourire.', '/parcours-de-soins-orthodontie-montmorency'],
      ], null, { long: [2] }),
      metier_image_1: I('Carte métier 1 — photo', 'metier-bagues', 'Adolescente souriante avec des bagues'),
      metier_image_2: I('Carte métier 2 — photo', 'aligneurs', 'Aligneurs transparents'),
      metier_image_3: I('Carte métier 3 — photo', 'scanner-medit', 'Empreinte numérique au scanner intra-oral'),
      // --- Une famille de patients
      famille_kicker: T('Accroche « Au plus près de vous »', 'Au plus près de vous'),
      famille_title: T('Titre « Famille de patients »', 'Plus qu’un cabinet : *une famille* de patients.'),
      famille_text: A('Texte « Famille de patients »', 'Enfants, ados, adultes, parents, jeunes mariés… Chaque sourire a une histoire. Au quotidien, nous prenons le temps d’écouter, de rassurer, et de partager les petites victoires de votre traitement.'),
      famille_quote: A('Citation « Famille de patients »', 'Une équipe humaine, attentionnée — on se sent comme à la maison.'),
      famille_image_1: I('Famille — grande photo', 'famille-patients', 'Une adolescente et sa mère en rendez-vous'),
      famille_image_2: I('Famille — photo verticale', 'fauteuil-detail', 'Fauteuil de soins du cabinet'),
      // --- Philosophie & praticiens
      philosophie_kicker: T('Accroche « Notre philosophie »', 'Notre philosophie'),
      philosophie: A('Citation « Notre philosophie »', 'Soigner avec *bienveillance*, écouter avec attention, et construire ensemble un sourire qui vous ressemble — durablement.', 'Les mots entre *astérisques* s’affichent en italique doré.'),
      praticiens_kicker: T('Accroche praticiens', 'Vos praticiens'),
      praticiens_title: T('Titre praticiens', 'Deux orthodontistes *exclusifs*, un seul interlocuteur du début à la fin.'),
      praticiens_text: A('Texte praticiens', 'Vous êtes suivi(e) par le même praticien tout au long de votre traitement — un engagement de continuité, de proximité et d’exigence clinique.'),
      // --- Spécialités
      specialites_kicker: T('Accroche « Nos spécialités »', 'Nos spécialités'),
      specialites_title: T('Titre « Nos spécialités »', 'Un traitement adapté *à chaque âge*, à chaque mode de vie.'),
      specialites: ROWS('Les 3 spécialités (photo associée ci-dessous)', ['Titre', 'Texte', 'Lien'], [
        ['Enfant & adolescent', 'Dépistage dès 7 ans, traitements interceptifs et appareils multibagues adaptés à la croissance.', '/orthodontie-enfant-traitement-precoce-montmorency'],
        ['Aligneurs invisibles', 'Gouttières transparentes amovibles, conçues à partir d’empreintes 3D — esthétiques et confortables.', '/invisalign-aligneurs-invisibles-montmorency'],
        ['Orthodontie adulte', 'Bagues céramiques discrètes ou aligneurs invisibles, pour des résultats durables à tout âge.', '/traitements-orthodontie-montmorency'],
      ], null, { long: [1] }),
      specialite_image_1: I('Spécialité 1 — photo', 'specialite-enfant', 'Jeune fille souriante avec des bagues'),
      specialite_image_2: I('Spécialité 2 — photo', 'traitement-aligneur-main', 'Aligneur transparent tenu entre les doigts'),
      specialite_image_3: I('Spécialité 3 — photo', 'specialite-adulte', 'Femme adulte souriante'),
      // --- Le cabinet (bandeau photo) et l'excellence
      cabinet_title: T('Titre bandeau photo du cabinet', 'Quatre salles privatives, *deux scanners iTero*, une imagerie 3D dédiée.'),
      cabinet_text: A('Texte bandeau photo du cabinet', 'Un environnement clinique pensé pour votre confort et la précision de chaque geste — au cœur de Montmorency.'),
      cabinet_band_image: I('Photo du bandeau', 'salle-soins', 'Salle de soins privative du cabinet'),
      excellence_kicker: T('Accroche « L’excellence en pratique »', 'L’excellence en pratique'),
      excellence_title: T('Titre « L’excellence en pratique »', 'Une médecine de précision, dans un environnement *d’exception*.'),
      excellence_text: A('Texte « L’excellence en pratique »', 'Chaque détail de notre cabinet a été pensé pour la sécurité, le confort et la précision : de la stérilisation certifiée ISO aux scanners 3D dernière génération, en passant par nos salles de soins privatives.'),
      // --- Parcours, avant/après, avis, contact
      parcours_kicker: T('Accroche parcours', 'Parcours patient'),
      parcours_title: T('Titre parcours', 'De la première consultation à votre *sourire final*.'),
      parcours_lead: A('Texte parcours', 'Un parcours en trois temps, expliqué à chaque étape. Le traitement ne commence jamais sans votre accord.'),
      avantapres_kicker: T('Accroche avant/après', 'Avant / après'),
      avantapres_title: T('Titre avant/après', 'Des résultats qui *parlent d’eux-mêmes*.'),
      avis_kicker: T('Accroche avis', 'Avis patients'),
      avis_title: T('Titre avis', 'Ce que disent *nos patients*.'),
      avis_note: T('Note des avis', '4,9 / 5 — Avis vérifiés'),
      avis_quote: A('Avis principal', 'Une équipe d’une grande rigueur clinique, à l’écoute, et un cabinet impeccable. Trois ans après le retrait des bagues, le résultat tient parfaitement. Je recommande sans la moindre réserve.'),
      avis_author: T('Auteur de l’avis principal', 'Patiente — adulte 38 ans · traitement Invisalign® / Angel Aligner'),
      avis_quote_2: A('Second avis (court)', 'Une équipe humaine, attentionnée : on se sent comme à la maison.'),
      avis_author_2: T('Auteur du second avis', 'Avis patient'),
      avis_list: ROWS('Autres avis patients', ['Avis', 'Auteur'], [
        ['Un travail et résultat exceptionnels pour ma fille ! M. Wanono est extrêmement pédagogue, sympathique et prend le temps de bien tout expliquer et responsabiliser l’enfant.', 'Parent d’une patiente'],
        ['Je recommande ce cabinet d’orthodontie. J’ai été suivie par Mme Telegat et son assistante Jasmine pendant 18 mois suite à la pose de bagues (femme adulte de 49 ans). Le suivi est sérieux et très professionnel. On ressent immédiatement l’expérience et l’expertise pendant toute la prise en charge.', 'Patiente adulte, 49 ans · bagues'],
        ['Suivi durant l’enfance pendant plusieurs années, après 10 ans d’arrêt du traitement mes dents sont toujours impeccables. Professionnel compétent et très agréable. Je recommande à 100 % le Dr Wanono.', 'Ancien patient'],
      ], null, { long: [0] }),
      contact_kicker: T('Accroche bloc final', 'Premier rendez-vous'),
      contact_title: T('Titre bloc final', 'Prêt(e) à transformer *votre sourire* ?'),
      contact_text: A('Texte bloc final', 'Réservez votre consultation directement en ligne, ou contactez le secrétariat pour échanger sur votre projet.'),
      // --- Liste « Par où commencer » (pages intérieures et assistant)
      start_items: ROWS('Liste « Par où commencer » (bloc de navigation rapide)', ['Question', 'Réponse courte', 'Lien (adresse de la page, ex. /contact)'], [
        ['Mon enfant a 6 ou 7 ans : faut-il déjà consulter ?', 'Un bilan de croissance, rarement un appareil.', '/orthodontie-enfant-traitement-precoce-montmorency'],
        ['Adulte, je voudrais un traitement discret.', 'Aligneurs transparents ou bagues céramiques.', '/invisalign-aligneurs-invisibles-montmorency'],
        ['C’est ma première consultation.', 'Déroulé, durée, ce qu’il faut prévoir.', '/preparer-premiere-consultation-orthodontiste'],
        ['Mon appareil est décollé ou me blesse.', 'Que faire en attendant, et quand appeler.', '/urgences-appareil-orthodontique'],
      ], 'Une ligne par situation. Les flèches changent l’ordre.', { long: [] }),
    },
  },

  cabinet: {
    path: '/cabinet-orthodontie-montmorency',
    title: 'Le cabinet & l’équipe',
    nav: 'Le cabinet',
    seo: {
      title: 'Le cabinet et l’équipe | Orthodontiste Montmorency (95)',
      description: "Les Drs Wanono et Telegat, orthodontistes exclusifs à Montmorency depuis 2004 : cabinet numérique, stérilisation certifiée, suivi par le même praticien.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Le cabinet & l’équipe'),
      hero_title: T('Titre', 'Une équipe dédiée à *votre sourire*.'),
      hero_lead: A('Introduction', "Un cabinet à taille humaine, tenu par les Drs Wanono et Telegat depuis 2004. Vous n'êtes pas un numéro : vous êtes suivi(e) par le même praticien tout au long de votre traitement."),
      hero_image: I('Photo de l’équipe', 'equipe-drs-telegat-wanono', 'Les Drs Narcisa Telegat et Jérôme Wanono'),
      wanono_name: T('Dr Wanono — nom', 'Dr Jérôme Wanono'),
      wanono_role: T('Dr Wanono — titre', 'Orthodontiste qualifié, exercice exclusif'),
      wanono_facts: A('Dr Wanono — repères', 'Plus de 20 ans d’exercice\nMSc Orthodontie, Université de Montréal', 'Une information par ligne.'),
      wanono_bio: R('Dr Wanono — présentation', "<p>Orthodontiste exclusif depuis plus de vingt ans, le Dr Wanono prend en charge l'orthodontie de l'enfant comme de l'adulte, en technique conventionnelle et invisible.</p><p>Passionné par la pédagogie médicale, il anime une chaîne YouTube dédiée à l'information des patients.</p>"),
      wanono_photo: I('Dr Wanono — portrait', 'dr-jerome-wanono', 'Portrait du Dr Jérôme Wanono'),
      telegat_name: T('Dr Telegat — nom', 'Dr Narcisa Telegat'),
      telegat_role: T('Dr Telegat — titre', 'Exercice exclusif de l’orthodontie'),
      telegat_facts: A('Dr Telegat — repères', 'Plus de 24 ans d’exercice\nAncienne attachée de consultation à l’Hôpital de Nanterre\nInvisalign® & Angel Aligner', 'Une information par ligne.'),
      telegat_bio: R('Dr Telegat — présentation', "<p>Le Dr Telegat exerce l'orthopédie dento-faciale exclusive avec une approche douce, particulièrement appréciée des enfants et des adolescents.</p><p>Elle accompagne ses patients dans la durée, du dépistage précoce à la phase de contention, avec un haut niveau d'exigence clinique.</p>"),
      telegat_photo: I('Dr Telegat — portrait', 'dr-narcisa-telegat', 'Portrait du Dr Narcisa Telegat'),
      plateau_title: T('Titre plateau technique', 'Un cabinet *entièrement numérique*.'),
      plateau_text: R('Texte plateau technique', "<p>Les empreintes sont réalisées par caméra optique 3D : pas de pâte, une réplique numérique exacte de la denture et une simulation du résultat avant tout engagement.</p><p>Stérilisation : deux stérilisateurs Getinge et W&amp;H, certifiés ISO 9001 et CE 0051 / IMQ.</p>"),
      gallery_1: I('Galerie — photo 1', 'salle-soins', 'Salle de soins du cabinet'),
      gallery_2: I('Galerie — photo 2', 'salle-attente-2', "Salle d'attente"),
      gallery_3: I('Galerie — photo 3', 'fauteuil-detail', 'Fauteuil de soins'),
      gallery_4: I('Galerie — photo 4', 'radiographie', 'Radiographie panoramique'),
      gallery_5: I('Galerie — photo 5', 'scanner-ecran', 'Scanner intra-oral et écran de modélisation 3D'),
      gallery_6: I('Galerie — photo 6', 'fauteuils', 'Fauteuils de soins'),
    },
  },

  traitements: {
    path: '/traitements-orthodontie-montmorency',
    title: 'Traitements',
    nav: 'Traitements',
    seo: {
      title: 'Traitements orthodontiques à Montmorency | Bagues, Invisalign, Angel, enfant',
      description: "Orthodontie de l'enfant, de l'adolescent et de l'adulte à Montmorency : bagues métal ou céramique, Invisalign et Angel Aligner, disjoncteur, contention.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Traitements'),
      hero_title: T('Titre', 'Un sourire harmonieux, *à tout âge*.'),
      hero_lead: A('Introduction', "Du premier dépistage chez l'enfant aux solutions discrètes pour l'adulte, chaque traitement est choisi après un bilan complet, selon votre situation et votre mode de vie."),
      cards: ROWS('Cartes des traitements (photo associée ci-dessous, dans l’ordre)', ['Titre', 'Texte', 'Points clés (séparés par « ; »)', 'Durée', 'Lien (optionnel)'], [
        ['Invisalign® & Angel Aligner — Aligneurs invisibles', 'L’alternative esthétique et amovible pour aligner vos dents sans bagues.', 'Quasi invisible ; Amovible pour manger ; Confort optimal ; Visites espacées', '6 à 18 mois', '/invisalign-aligneurs-invisibles-montmorency'],
        ['Orthodontie enfant & adolescent', 'Dépistage précoce dès 6 ans et traitements adaptés à la croissance.', 'Bilan proposé dès 6 ans ; Appareils interceptifs ; Multi-attaches modernes ; Suivi ludique', '12 à 24 mois', '/orthodontie-enfant-traitement-precoce-montmorency'],
        ['Orthodontie adulte', 'Bagues métal ou céramique, aligneurs : des solutions discrètes pour retrouver un sourire harmonieux à tout âge.', 'Aligneurs ou céramique ; Préparation à la prothèse ; Pré-implantaire ; Approche douce', '9 à 24 mois', ''],
        ['Orthodontie linguale', 'Bagues fixées sur la face interne des dents, totalement invisibles.', '100 % invisible ; Sur mesure ; Haute précision ; Adultes & ados', '12 à 24 mois', ''],
        ['Contention & maintien', 'Stabilisation des résultats à long terme après traitement actif.', 'Fil collé invisible ; Gouttière nocturne ; Suivi annuel', 'Permanent', ''],
      ], null, { long: [1, 2] }),
      card_image_1: I('Carte 1 — photo', 'traitement-aligneur-main', 'Aligneur transparent tenu entre les doigts'),
      card_image_2: I('Carte 2 — photo', 'specialite-enfant', 'Jeune fille souriante avec des bagues'),
      card_image_3: I('Carte 3 — photo', 'traitement-ceramique', 'Sourire avec bagues céramiques'),
      card_image_4: I('Carte 4 — photo', 'traitement-linguale', 'Bagues linguales vues au miroir'),
      card_image_5: I('Carte 5 — photo', 'contention-fil', 'Fil de contention collé derrière les dents du bas'),
      options: ROWS('Tableau des techniques', ['Technique', 'Pour qui', 'Durée indicative', 'En bref'], [
        ['Bagues métal ou céramique (multi-attaches)', 'Enfants, ados, adultes', '12 à 24 mois', 'La référence : contrôle précis de chaque dent. La céramique est plus discrète.'],
        ['Invisalign® & Angel Aligner', 'Ados, adultes', '6 à 18 mois', 'Gouttières transparentes amovibles, conçues à partir de votre empreinte 3D.'],
        ['Orthodontie linguale', 'Ados, adultes', '12 à 24 mois', 'Attaches collées sur la face interne des dents, invisibles de face.'],
        ['Traitement précoce / interceptif', 'Enfants dès 6–7 ans', '6 à 12 mois', 'Corriger tôt un problème de croissance des mâchoires.'],
        ['Contention', 'Après tout traitement', 'Long terme', 'Fil collé invisible ou gouttière de nuit, suivi annuel.'],
      ], 'Une ligne par technique.'),
      adulte_title: T('Titre orthodontie adulte', "Adulte : il n'est *jamais trop tard*."),
      adulte_text: R('Texte orthodontie adulte', "<p>Aligneurs ou bagues céramiques, préparation à une prothèse ou à un implant : l'orthodontie adulte se fait en douceur, avec des solutions discrètes. Le bilan permet de vérifier que les gencives et l'os sont prêts.</p>"),
      adulte_image: I('Photo orthodontie adulte', 'bureau-consultation', 'Consultation au cabinet'),
      cta_title: T('Titre encadré final', 'Pas sûr(e) du *traitement adapté* ?'),
      cta_text: A('Texte encadré final', 'La première consultation sert justement à cela : identifier la solution la plus adaptée à votre situation, sans engagement.'),
    },
  },

  precoce: {
    path: '/orthodontie-enfant-traitement-precoce-montmorency',
    title: 'Traitement précoce de l’enfant',
    nav: 'Enfant : traitement précoce',
    treatment: true,
    seo: {
      title: 'Orthodontie de l’enfant dès 6–7 ans à Montmorency | Traitement précoce',
      description: "Faut-il consulter un orthodontiste dès 6–7 ans ? Dépistage, surveillance et traitement interceptif expliqués aux parents par le cabinet de Montmorency.",
    },
    sections: {
      title: T('Titre', 'Traitement précoce : *oui ou non* ?'),
      lead: A('Introduction', "Consulter tôt ne veut pas dire repartir avec un appareil. C'est d'abord un bilan de croissance, pour vérifier que les mâchoires et les dents définitives se mettent en place sainement."),
      facts: A('En bref', 'Premier bilan : dès 6–7 ans\nTraitement immédiat : environ 15 % des enfants\nDurée d’un traitement interceptif : 6 à 12 mois\nSinon : simple surveillance', TREATMENT_FACTS_HELP),
      image: I('Photo', 'soins-en-cours', 'Un enfant pendant un rendez-vous de contrôle'),
      body: R('Texte de la page', `<p>Chers parents, beaucoup pensent encore que l'orthodontie ne concerne que les adolescents. L'orthodontie moderne repose pourtant sur une notion clé : la prévention et l'interception précoce.</p>
<h2>Le bilan dès 6–7 ans : l'âge de la prévention</h2>
<p>Un premier bilan de dépistage est recommandé dès 6 ou 7 ans. À cette période de « denture mixte », les premières dents définitives cohabitent avec les dents de lait : les os sont encore malléables, ce qui permet de guider la croissance avec une grande efficacité.</p>
<p><strong>Le chiffre clé :</strong> seuls 15 % environ des enfants vus à cet âge ont réellement besoin d'un traitement immédiat. Pour les autres, la consultation se résume à une surveillance.</p>
<p>Aligner parfaitement les dents à cet âge n'a pas d'intérêt : l'enfant a encore une douzaine de dents de lait. On attend la denture définitive, vers 12 ans, pour l'alignement. À 7 ans, on corrige uniquement les anomalies osseuses ou les troubles fonctionnels importants.</p>
<h2>D'où viennent les troubles orthodontiques ?</h2>
<ul><li><strong>L'hérédité :</strong> la forme, la taille et le décalage des mâchoires se transmettent souvent des parents aux enfants.</li>
<li><strong>La perte prématurée d'une dent de lait :</strong> les dents voisines glissent dans l'espace et la dent définitive perd son guide.</li>
<li><strong>Une usure asymétrique des dents de lait :</strong> l'enfant dévie sa mâchoire pour mâcher, ce qui peut rendre la croissance asymétrique.</li>
<li><strong>Certaines habitudes :</strong> respiration par la bouche (végétations, allergies) ou déglutition atypique, langue placée entre les dents.</li></ul>
<h2>Ce que l'on traite en priorité</h2>
<p>Pour les enfants concernés, un traitement interceptif court (6 à 12 mois) corrige les déséquilibres avant qu'ils ne deviennent irréversibles :</p>
<ul><li>les décalages de croissance, notamment l'<strong>articulé croisé</strong>, très bien corrigé par un <a href="/disjoncteur-maxillaire-enfant-montmorency">disjoncteur maxillaire</a> ;</li>
<li>la <strong>béance antérieure</strong>, quand les dents du haut et du bas ne se touchent pas à la fermeture ;</li>
<li>la <strong>protection des incisives</strong> trop avancées, plus exposées aux chocs.</li></ul>
<h2>Des bénéfices pour la santé globale</h2>
<ul><li>Mastication et digestion facilitées.</li>
<li>Respiration nasale et meilleur sommeil : élargir un palais étroit libère les voies aériennes.</li>
<li>Prévention des troubles de l'articulation de la mâchoire (ATM).</li>
<li>Brossage plus facile, moins de caries et de problèmes de gencives.</li></ul>
<p>Dans la grande majorité des cas, vous repartirez avec une bonne nouvelle : « Tout va bien, on se revoit dans un an. »</p>`),
    },
  },

  disjoncteur: {
    path: '/disjoncteur-maxillaire-enfant-montmorency',
    title: 'Disjoncteur maxillaire',
    nav: 'Disjoncteur maxillaire',
    treatment: true,
    seo: {
      title: 'Disjoncteur maxillaire chez l’enfant à Montmorency | Palais étroit',
      description: "Palais trop étroit, articulé croisé : le disjoncteur maxillaire sur mesure, conçu à partir d'une empreinte numérique. Âge idéal et déroulement expliqués.",
    },
    sections: {
      title: T('Titre', 'Le disjoncteur maxillaire, pour un *palais trop étroit*.'),
      lead: A('Introduction', "Corriger un palais trop étroit chez l'enfant grâce à un disjoncteur sur mesure, conçu à partir d'une empreinte numérique."),
      facts: A('En bref', 'Âge idéal : 7 à 9 ans\nMoins efficace : après 13–14 ans\nEmpreinte : numérique, sans pâte', TREATMENT_FACTS_HELP),
      image: I('Photo', 'scanner-ecran', 'Empreinte numérique d’une arcade dentaire'),
      body: R('Texte de la page', `<p>L'interception précoce des anomalies de croissance permet d'éviter des traitements plus lourds à l'adolescence. Le disjoncteur maxillaire est l'appareil de référence pour élargir un palais trop étroit.</p>
<h2>Pourquoi un disjoncteur chez l'enfant ?</h2>
<p>Quand la mâchoire supérieure manque de largeur, toute la bouche et le visage s'en ressentent :</p>
<ul><li><strong>Articulé croisé :</strong> les dents du haut se retrouvent à l'intérieur des dents du bas au lieu de les recouvrir.</li>
<li><strong>Décentrage de la mâchoire du bas :</strong> le disjoncteur la replace au centre.</li>
<li><strong>Mastication d'un seul côté :</strong> on évite une asymétrie du visage et des douleurs articulaires.</li></ul>
<h2>Le bon moment : la denture mixte stable</h2>
<p>L'idéal est d'intervenir vers 7, 8 ou 9 ans, quand dents de lait et premières dents définitives cohabitent sans chute imminente : elles offrent de bons points d'appui pour l'appareil.</p>
<p>À cet âge, la suture du palais n'est pas encore soudée : la disjonction est rapide, indolore et très efficace. Elle l'est beaucoup moins à partir de 13 ou 14 ans, car l'os se rigidifie après la puberté.</p>
<h2>Un disjoncteur anatomique conçu en numérique</h2>
<p>Pas de moulage en pâte : nos disjoncteurs sont conçus sur mesure à partir d'une empreinte réalisée avec notre caméra 3D. Le scanner modélise la bouche de l'enfant en quelques secondes pour un appareil parfaitement ajusté et confortable.</p>`),
    },
  },

  invisalign: {
    path: '/invisalign-aligneurs-invisibles-montmorency',
    title: 'Invisalign & Angel Aligner',
    nav: 'Aligneurs Invisalign & Angel',
    treatment: true,
    seo: {
      title: 'Invisalign et Angel Aligner à Montmorency (95) | Aligneurs transparents',
      description: "Aligneurs transparents Invisalign® et Angel Aligner à Montmorency : avantages, port quotidien, durée, limites et coût, par deux orthodontistes exclusifs.",
    },
    sections: {
      title: T('Titre', 'Aligneurs transparents *Invisalign® & Angel Aligner*.'),
      lead: A('Introduction', "Des gouttières transparentes sur mesure pour aligner les dents de façon quasi invisible, planifiées par un orthodontiste exclusif."),
      facts: A('En bref', 'Cabinet : Invisalign® Diamond Provider · Angel Aligner\nPort : environ 22 h sur 24\nChangement de gouttières : toutes les 2 semaines\nContrôles : toutes les 6 à 8 semaines\nDurée : 8 à 15 mois en général', TREATMENT_FACTS_HELP),
      image: I('Photo', 'aligneurs', 'Aligneurs transparents'),
      body: R('Texte de la page', `<p>Les aligneurs transparents, comme Invisalign® et Angel Aligner, corrigent l'alignement des dents de façon quasi invisible. Au cabinet, chaque traitement est planifié sur mesure à partir de votre empreinte 3D.</p>
<h2>Les avantages d'une solution amovible</h2>
<ul><li><strong>Discrétion et confort :</strong> pas de fils ni d'attaches métalliques, moins d'irritations.</li>
<li><strong>Liberté au quotidien :</strong> on les retire pour manger, boire autre chose que de l'eau et se brosser les dents.</li>
<li><strong>Prévisibilité :</strong> la simulation 3D montre le plan de traitement et le résultat visé avant de commencer.</li></ul>
<h2>Comment se déroule le traitement ?</h2>
<ol><li><strong>Diagnostic :</strong> analyse de votre occlusion, puis prescription des mouvements dentaires pour la fabrication sur mesure.</li>
<li><strong>Phase active :</strong> chaque jeu d'aligneurs se porte environ 22 heures sur 24 pendant deux semaines.</li>
<li><strong>Progression :</strong> les gouttières successives déplacent les dents en douceur.</li>
<li><strong>Suivi :</strong> contrôle toutes les 6 à 8 semaines. La durée totale est généralement de 8 à 15 mois selon la complexité.</li></ol>
<h2>Coût et limites</h2>
<p>Un traitement par aligneurs n'est pas forcément plus cher que des bagues : pour les cas simples, le budget est souvent comparable ; pour les cas complexes, il peut être équivalent ou un peu plus élevé. Tous les cas ne s'y prêtent pas : seul l'examen clinique permet de savoir si vous êtes un bon candidat. Lorsque des <a href="/extraction-premolaires-orthodontie-montmorency">extractions de prémolaires</a> sont nécessaires, nous recommandons plutôt les bagues.</p>
<h2>Le praticien compte plus que la marque</h2>
<p>La réussite ne dépend pas de la marque de la gouttière mais du diagnostic et de la planification des mouvements. Avec plus de 15 ans de pratique des aligneurs, les Drs Telegat et Wanono maîtrisent la biomécanique des cas simples comme complexes.</p>`),
    },
  },

  extractions: {
    path: '/extraction-premolaires-orthodontie-montmorency',
    title: 'Extractions de prémolaires',
    nav: 'Extractions de prémolaires',
    treatment: true,
    seo: {
      title: 'Extraction de prémolaires en orthodontie | Cabinet de Montmorency',
      description: "Pourquoi extraire des prémolaires lors d'un traitement orthodontique ? Indications, risques d'un refus et choix des bagues, expliqués par vos orthodontistes.",
    },
    sections: {
      title: T('Titre', 'Extractions de prémolaires : le choix de la *santé et de la stabilité*.'),
      lead: A('Introduction', "Quand l'alignement seul ne suffit pas : pourquoi certaines extractions garantissent un résultat sain et durable."),
      facts: A('En bref', 'Indication : manque de place important ou dents très avancées\nNombre : 2 (en haut) ou 4 (haut et bas)\nAppareil recommandé : bagues', TREATMENT_FACTS_HELP),
      image: I('Photo', 'radiographie', 'Radiographie panoramique'),
      body: R('Texte de la page', `<p>Notre priorité est de préserver la santé de votre bouche à long terme tout en construisant un sourire harmonieux. Dans certaines situations, l'alignement seul ne suffit pas : il devient médicalement nécessaire d'extraire des prémolaires, deux en haut ou quatre réparties sur les deux mâchoires.</p>
<h2>Pourquoi est-ce parfois indispensable ?</h2>
<p>Une extraction n'est jamais un choix de facilité. Elle répond à un manque de place sévère (encombrement) ou à des dents trop avancées (proalvéolie) :</p>
<ul><li><strong>Créer l'espace nécessaire</strong> sans pousser les dents hors des limites de l'os.</li>
<li><strong>Harmoniser le profil :</strong> reculer des incisives trop projetées pour retrouver une fermeture naturelle des lèvres.</li>
<li><strong>Rétablir une bonne mastication,</strong> qui protège les articulations de la mâchoire.</li></ul>
<h2>Le risque de refuser les extractions</h2>
<p>Aligner les dents à tout prix, avec une expansion excessive alors que l'os ne le permet pas, peut nuire à la santé de la bouche :</p>
<ul><li><strong>Déchaussement et récessions :</strong> les racines manquent de support et la gencive se rétracte durablement.</li>
<li><strong>Récidive :</strong> des dents placées trop en avant reviennent souvent à leur position après le retrait de l'appareil.</li>
<li><strong>Problèmes de gencives précoces :</strong> brossage plus difficile, accumulation de plaque.</li></ul>
<h2>Pourquoi des bagues plutôt que des gouttières ?</h2>
<p>Avec 25 ans d'orthodontie fixe et plus de 15 ans de pratique des aligneurs, nous ne recommandons pas les gouttières seules quand des extractions sont nécessaires :</p>
<ul><li><strong>Les bagues contrôlent l'axe des racines :</strong> la dent se déplace parallèlement, de façon maîtrisée.</li>
<li><strong>Avec des aligneurs, la dent a tendance à basculer</strong> dans l'espace d'extraction, ce qui fragilise le résultat.</li></ul>`),
    },
  },

  kine: {
    path: '/orthodontie-kinesitherapie-maxillo-faciale-montmorency',
    title: 'Orthodontie & kinésithérapie',
    nav: 'Orthodontie & kinésithérapie',
    treatment: true,
    seo: {
      title: 'Orthodontie et kinésithérapie maxillo-faciale | Montmorency',
      description: "Déglutition atypique, respiration buccale, tensions de la mâchoire : comment la rééducation maxillo-faciale stabilise un traitement orthodontique.",
    },
    sections: {
      title: T('Titre', 'Orthodontie & kinésithérapie : l’alliance pour un *sourire durable*.'),
      lead: A('Introduction', 'Rééduquer la déglutition, la respiration et l’articulation de la mâchoire pour stabiliser les résultats.'),
      facts: A('En bref', 'Pour qui : déglutition atypique, respiration buccale, tensions de la mâchoire\nQuand : avant, pendant ou après le traitement\nObjectif : éviter que les dents ne bougent à nouveau', TREATMENT_FACTS_HELP),
      image: I('Photo', 'bureau-consultation', 'Consultation au cabinet'),
      body: R('Texte de la page', `<p>L'orthodontie ne se résume pas à poser des bagues ou des gouttières. Pour garantir la stabilité des résultats, l'intervention d'un kinésithérapeute spécialisé en rééducation maxillo-faciale est souvent essentielle.</p>
<h2>Les habitudes qui menacent le résultat</h2>
<ul><li><strong>La déglutition atypique :</strong> la langue pousse en permanence contre les dents.</li>
<li><strong>La respiration par la bouche,</strong> lorsqu'elle devient chronique.</li>
<li><strong>Les tensions de l'articulation temporo-mandibulaire (ATM),</strong> qui gênent l'ouverture et la fermeture de la bouche.</li>
<li><strong>Les répercussions sur la posture.</strong></li></ul>
<h2>Le rôle du kinésithérapeute</h2>
<p>Par des exercices sur mesure, il rééduque les muscles du visage et de la bouche, apprend à placer la langue au repos et favorise le retour à une respiration nasale. Il agit ainsi sur les causes profondes du déplacement des dents.</p>
<h2>Une prise en charge commune</h2>
<p>Cette collaboration est particulièrement utile en cas de chirurgie des mâchoires (orthognathique) ou de douleurs articulaires chroniques. Elle s'intègre à toutes les étapes : avant, pendant ou après le traitement.</p>`),
    },
  },

  bruxisme: {
    path: '/bruxisme-gouttiere-occlusale-montmorency',
    title: 'Bruxisme & gouttière occlusale',
    nav: 'Bruxisme & gouttière',
    treatment: true,
    seo: {
      title: 'Bruxisme et gouttière de libération occlusale | Montmorency',
      description: "Vous serrez ou grincez des dents ? Signes d'alerte et gouttière de libération occlusale sur mesure au cabinet d'orthodontie de Montmorency.",
    },
    sections: {
      title: T('Titre', 'Bruxisme & *gouttière de libération occlusale*.'),
      lead: A('Introduction', 'Vous serrez ou grincez des dents ? Une gouttière sur mesure protège vos dents et soulage la mâchoire.'),
      facts: A('En bref', 'Port : surtout la nuit\nFabrication : sur mesure, à partir d’une empreinte numérique\nObjectif : protéger l’émail et détendre les muscles', TREATMENT_FACTS_HELP),
      image: I('Photo', 'gouttiere-bruxisme', 'Gouttière occlusale transparente sur mesure'),
      body: R('Texte de la page', `<p>Le bruxisme, c'est le fait de serrer ou de grincer des dents, le plus souvent sans s'en rendre compte, pendant le sommeil. Souvent lié au stress et à l'occlusion, il exerce des forces importantes sur les dents, les muscles et les articulations de la mâchoire.</p>
<h2>Les signes qui doivent alerter</h2>
<ul><li>Une usure anormale des dents, des fissures ou des éclats d'émail.</li>
<li>Des douleurs ou tensions dans la mâchoire, les tempes ou la nuque au réveil.</li>
<li>Des maux de tête le matin, des dents plus sensibles.</li>
<li>Des craquements ou une fatigue de l'articulation de la mâchoire.</li></ul>
<h2>La gouttière de libération occlusale</h2>
<p>C'est une gouttière transparente, réalisée sur mesure à partir d'une empreinte numérique, portée principalement la nuit :</p>
<ul><li>elle protège l'émail en créant une surface de glissement entre les dents du haut et du bas ;</li>
<li>elle détend les muscles de la mastication et soulage l'articulation ;</li>
<li>elle stabilise l'occlusion et limite l'usure des dents.</li></ul>
<p>Lors du bilan, nous évaluons votre occlusion afin de concevoir une gouttière adaptée à votre anatomie.</p>`),
    },
  },

  parcours: {
    path: '/parcours-de-soins-orthodontie-montmorency',
    title: 'Parcours de soins & première consultation',
    nav: 'Première consultation',
    seo: {
      title: 'Première consultation chez l’orthodontiste | Parcours de soins, Montmorency',
      description: "Consultation initiale, bilan orthodontique 3D, plan de traitement : comment se passe votre prise en charge au cabinet de Montmorency, étape par étape.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Parcours de soins'),
      hero_title: T('Titre', 'Votre première consultation, *et la suite*.'),
      hero_lead: A('Introduction', 'Consultation, bilan 3D, plan de traitement : chaque étape est expliquée, et rien ne commence sans votre accord. Le cabinet accueille les patients de Montmorency, Enghien-les-Bains, Soisy-sous-Montmorency, Deuil-la-Barre, Domont, Saint-Brice-sous-Forêt et des environs. Notre expertise est au service des patients de toute l’Île-de-France et de province.'),
      prepare_title: T('Titre « Préparer votre venue »', 'Préparer votre venue'),
      prepare_text: R('Liste « Préparer votre venue »', "<ul><li>Prenez rendez-vous sur Doctolib ou par téléphone.</li><li>Notez vos questions et ce qui vous gêne (esthétique, douleur, mastication…).</li><li>Pour un enfant, la présence d'un parent est nécessaire.</li><li>Prévoyez 15 à 20 minutes de consultation.</li></ul>", 'À compléter par le cabinet : documents à apporter (carte Vitale, mutuelle, radios récentes…).'),
      step1_title: T('Étape 1 — titre', 'La consultation initiale'),
      step1_meta: T('Étape 1 — durée', '15 à 20 minutes'),
      step1_text: R('Étape 1 — texte', "<p>Un moment d'échange et de première évaluation, pour savoir si un traitement est nécessaire et quand le commencer.</p><ul><li><strong>Votre demande :</strong> attentes esthétiques ou fonctionnelles, gênes éventuelles, antécédents médicaux.</li><li><strong>L'examen :</strong> dents, mâchoires, visage et profil, mais aussi la déglutition et la respiration.</li><li><strong>Le premier avis :</strong> s'il est trop tôt, notamment chez l'enfant, une surveillance est proposée tous les 6, 9 ou 12 mois. Si le moment est venu, on passe au bilan.</li></ul>"),
      step2_title: T('Étape 2 — titre', 'Le bilan orthodontique'),
      step2_meta: T('Étape 2 — durée', 'Empreintes 3D, radios, photos'),
      step2_text: R('Étape 2 — texte', "<p>L'étape technique indispensable au diagnostic : aucun plan de traitement ne peut être établi sans elle.</p><ul><li><strong>Les empreintes :</strong> réalisées avec une caméra optique 3D, sans pâte, pour une réplique numérique exacte de votre denture.</li><li><strong>Les radiographies :</strong> panoramique (toutes les dents et leurs racines) et téléradiographie de profil.</li><li><strong>Les photographies :</strong> dents et visage, au repos et en souriant.</li></ul><p>Ces données sont ensuite analysées par l'orthodontiste, en dehors de votre présence.</p>"),
      step3_title: T('Étape 3 — titre', 'Le plan de traitement et votre décision'),
      step3_meta: T('Étape 3 — durée', 'Explications, devis, décision partagée'),
      step3_text: R('Étape 3 — texte', "<p>L'orthodontiste vous revoit pour présenter ses conclusions : un moment d'explication et de choix partagé.</p><ul><li><strong>Le diagnostic :</strong> radios et modèles 3D à l'appui (manque de place, chevauchement, décalage des mâchoires…).</li><li><strong>Les solutions :</strong> bagues métal ou céramique, aligneurs Invisalign ou Angel Aligner, appareils amovibles ; durée estimée et rythme des contrôles.</li><li><strong>Le volet administratif :</strong> devis détaillé, consentement éclairé, prise en charge par l'Assurance maladie avant 16 ans et démarches auprès de la mutuelle.</li><li><strong>Votre décision :</strong> le traitement ne commence jamais sans votre accord.</li></ul>"),
      cta_title: T('Titre encadré final', 'Et si c’était votre *prochain sourire* ?'),
      cta_text: A('Texte encadré final', 'Lors du bilan, nous simulons en 3D le résultat avant tout engagement.'),
    },
  },

  honoraires: {
    path: '/honoraires-tarifs-orthodontie-montmorency',
    title: 'Honoraires',
    nav: 'Honoraires',
    seo: {
      title: 'Honoraires et remboursements | Orthodontiste Montmorency (95)',
      description: "Tarifs indicatifs du cabinet d'orthodontie de Montmorency : consultation, bilan, semestres de traitement enfant et adulte, Invisalign et Angel Aligner, contention. Devis remis à chaque patient.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Honoraires'),
      hero_title: T('Titre', 'Tarifs & remboursements, *en toute transparence*.'),
      hero_lead: A('Introduction', 'Un devis détaillé est remis à chaque patient avant tout traitement. Les montants ci-dessous sont indicatifs.'),
      fees: ROWS('Grille tarifaire', ['Acte', 'Détail', 'Tarif'], [
        ['Première consultation', 'Examen clinique et échange', '23 €'],
        ['Bilan orthodontique complet', 'Empreintes 3D, radiographies, plan de traitement', '180 €'],
        ['Semestre de traitement — enfant', 'Pris en charge par l’Assurance maladie avant 16 ans', 'à partir de 750 €'],
        ['Semestre de traitement — adulte', 'Non remboursé par l’Assurance maladie', 'à partir de 950 €'],
        ['Invisalign® / Angel Aligner — traitement complet', 'Selon la complexité', '3 500 € à 6 500 €'],
        ['Contention', 'Fil collé ou gouttière', 'à partir de 350 €'],
      ]),
      remboursement_title: T('Titre remboursements', 'Ce qui est remboursé'),
      remboursement_text: R('Texte remboursements', "<p>Avant 16 ans, les traitements commencés sont pris en charge en partie par l'Assurance maladie, sur accord préalable. Après 16 ans, ils ne sont pas remboursés par l'Assurance maladie, mais de nombreuses mutuelles proposent un forfait orthodontie.</p><p>Nous vous remettons un devis détaillé à transmettre à votre mutuelle avant de commencer.</p>", 'À vérifier par le cabinet (taux et modalités exactes).'),
    },
  },

  avantapres: {
    path: '/avant-apres-orthodontie-montmorency',
    title: 'Avant / après',
    nav: 'Avant / après',
    seo: {
      title: 'Avant / après : résultats d’orthodontie | Cabinet de Montmorency',
      description: "Cas réels traités au cabinet d'orthodontie de Montmorency, avec l'accord des patients : alignement, Invisalign et Angel Aligner, correction du sourire.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Avant / après'),
      hero_title: T('Titre', 'Des cas réels, *traités au cabinet*.'),
      hero_lead: A('Introduction', 'Faites glisser le curseur pour comparer la situation initiale et le résultat. Chaque cas est publié avec l’accord du patient ; chaque traitement est unique.'),
    },
  },

  videos: {
    path: '/videos-conseils-orthodontie',
    title: 'Vidéos & conseils',
    nav: 'Vidéos & conseils',
    seo: {
      title: 'Vidéos et conseils d’orthodontie | Dr Wanono, Montmorency',
      description: "Pose des bagues, brossage, radio panoramique, dents de lait : les vidéos explicatives du Dr Wanono, orthodontiste à Montmorency.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Vidéos & conseils'),
      hero_title: T('Titre', 'Les réponses en vidéo *du Dr Wanono*.'),
      hero_lead: A('Introduction', 'Des explications courtes pour mieux vivre votre traitement : premiers jours avec des bagues, brossage, examens, cas fréquents chez l’enfant.'),
    },
  },

  blog: {
    path: '/blog',
    title: 'Blog',
    nav: 'Blog',
    seo: {
      title: 'Blog d’orthodontie | Cabinet de Montmorency',
      description: "Conseils, explications et actualités pour mieux vivre votre traitement orthodontique, par le cabinet d'orthodontie de Montmorency.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Blog'),
      hero_title: T('Titre', 'Comprendre *votre sourire*.'),
      hero_lead: A('Introduction', 'Conseils, explications et actualités du cabinet.'),
    },
  },

  premiere: {
    path: '/preparer-premiere-consultation-orthodontiste',
    title: 'Préparer ma première consultation',
    nav: 'Préparer ma première consultation',
    seo: {
      title: 'Préparer sa première consultation chez l’orthodontiste | Montmorency',
      description: "Documents à apporter, déroulé, durée, tarif et remboursement : la check-list pour préparer votre première consultation au cabinet d'orthodontie de Montmorency.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Première consultation'),
      hero_title: T('Titre', 'Préparer votre *première consultation*.'),
      hero_lead: A('Introduction', 'Une check-list simple à garder sur votre téléphone ou à imprimer : ce qu’il faut apporter, comment se passe le rendez-vous, et ce qui vient ensuite.'),
      print_button: T('Bouton d’impression', 'Imprimer ou enregistrer en PDF'),
      bring_title: T('Titre « À apporter »', 'À apporter'),
      bring_items: ROWS('Liste « À apporter »', ['Élément', 'Pourquoi'], [
        ['Carte Vitale (ou attestation de droits)', 'Pour la prise en charge par l’Assurance maladie.'],
        ['Carte de mutuelle', 'Pour préparer le devis à transmettre à votre complémentaire santé.'],
        ['Courrier ou avis de votre dentiste, s’il vous a orienté', 'Pour connaître la raison de la consultation.'],
        ['Radiographies dentaires récentes, si vous en avez', 'Elles peuvent éviter de refaire un examen.'],
        ['La liste de vos traitements en cours et antécédents médicaux', 'Certains médicaments ou problèmes de santé comptent pour le traitement.'],
        ['Pour un enfant : le carnet de santé', 'Pour suivre sa croissance et ses antécédents.'],
      ], 'Une ligne par élément. Les flèches changent l’ordre.', { long: [1] }),
      who_title: T('Titre « Qui vient ? »', 'Qui *vient* ?'),
      who_text: R('Texte « Qui vient ? »', "<p>Pour un patient mineur, la présence d'un parent (ou du représentant légal) est indispensable : c'est lui qui donne son accord au traitement.</p><p>Vous pouvez venir accompagné(e) d'un proche si vous le souhaitez.</p>"),
      during_title: T('Titre « Pendant le rendez-vous »', 'Pendant le *rendez-vous*'),
      during_text: R('Texte « Pendant le rendez-vous »', "<ul><li>Durée : 15 à 20 minutes.</li><li>L'orthodontiste écoute votre demande, examine les dents, les mâchoires et le visage.</li><li>Vous savez à la fin si un traitement est utile et à quel moment. S'il est trop tôt, notamment chez l'enfant, une simple surveillance est proposée.</li><li>Si un traitement est envisagé, un bilan complet (empreintes 3D, radiographies, photos) est programmé.</li></ul>"),
      questions_title: T('Titre « Questions à poser »', 'Les questions à *poser*'),
      questions_items: ROWS('Questions à poser (une par ligne)', ['Question'], [
        ['Un traitement est-il nécessaire, et quand faut-il le commencer ?'],
        ['Quelles sont les options possibles (bagues, aligneurs…) dans mon cas ?'],
        ['Combien de temps durera le traitement, et à quel rythme seront les rendez-vous ?'],
        ['Quel sera le coût total, et quelle part sera remboursée ?'],
        ['Que se passera-t-il après le traitement (contention) ?'],
      ], 'Les flèches changent l’ordre.', { long: [] }),
      cost_title: T('Titre « Tarif et remboursement »', 'Tarif et *remboursement*'),
      cost_text: R('Texte « Tarif et remboursement »', "<p>Les tarifs de la consultation et du bilan sont rappelés ci-contre. Avant 16 ans, les traitements commencés sont pris en charge en partie par l'Assurance maladie, sur accord préalable. Un devis détaillé vous est remis avant tout traitement, à transmettre à votre mutuelle.</p>"),
      after_title: T('Titre « Et ensuite ? »', 'Et *ensuite* ?'),
      after_text: R('Texte « Et ensuite ? »', "<p>Après le bilan, l'orthodontiste vous présente le diagnostic, les solutions possibles et le devis. Le traitement ne commence jamais sans votre accord.</p>"),
      cta_title: T('Titre encadré final', 'Prêt(e) pour *votre rendez-vous* ?'),
      cta_text: A('Texte encadré final', 'Réservez en ligne à toute heure, ou appelez le secrétariat aux horaires d’ouverture.'),
    },
  },

  urgences: {
    path: '/urgences-appareil-orthodontique',
    title: 'Urgences & conseils pendant le traitement',
    nav: 'Urgences & conseils',
    seo: {
      title: 'Urgence orthodontique : bague décollée, fil qui pique, gouttière perdue | Montmorency',
      description: "Bague décollée, fil qui pique, gouttière perdue ou cassée, contention décollée : que faire en attendant et quand appeler le cabinet d'orthodontie de Montmorency.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Pendant votre traitement'),
      hero_title: T('Titre', 'Un petit souci avec *votre appareil* ?'),
      hero_lead: A('Introduction', 'La plupart des incidents ne sont pas graves et peuvent attendre quelques jours. Retrouvez ici que faire en attendant, et quand appeler le cabinet.'),
      alert_title: T('Encadré urgence — titre', 'Urgence vraie'),
      alert_text: R('Encadré urgence — texte', "<p>Choc sur les dents, dent cassée, déplacée ou expulsée, gonflement du visage, fièvre ou douleur intense : appelez le cabinet au {{telephone}}. En dehors des horaires d'ouverture, composez le <strong>15</strong>.</p><p>Dent définitive expulsée : tenez-la par la couronne, sans toucher la racine, conservez-la dans du lait ou dans la bouche, contre la joue, et consultez dans l'heure.</p>"),
      situations: ROWS('Situations (une ligne par incident)', ['Situation', 'Appareil', 'Que faire en attendant', 'Quand appeler'], [
        ['Une bague (attache) est décollée', 'Bagues', 'Si elle tient encore au fil, laissez-la en place. Si elle gêne, recouvrez-la de cire orthodontique. Si elle se détache complètement, conservez-la et apportez-la au cabinet.', 'Appelez le cabinet : le rendez-vous peut être avancé ou adapté.'],
        ['Un fil pique au fond de la bouche', 'Bagues', 'Repoussez doucement l’extrémité du fil avec le dos d’une cuillère ou une gomme de crayon propre, puis couvrez-la de cire. Ne coupez pas le fil vous-même sans l’accord du cabinet.', 'Appelez le cabinet si la gêne persiste malgré la cire.'],
        ['Irritation ou petite plaie de la joue ou de la lèvre', 'Bagues', 'Posez de la cire sur l’attache en cause et faites des bains de bouche à l’eau tiède salée. La muqueuse s’habitue en quelques jours.', 'Peut attendre le prochain rendez-vous.'],
        ['Douleur ou sensibilité après la pose ou un réglage', 'Tous', 'C’est normal pendant 2 à 4 jours : privilégiez une alimentation molle et, si besoin, votre antalgique habituel en respectant la notice.', 'Peut attendre. Appelez le cabinet si la douleur s’intensifie ou dure au-delà de quelques jours.'],
        ['Un élastique ou une ligature est perdu', 'Bagues', 'Remettez-le avec le matériel fourni si l’on vous a montré comment faire. Sinon, ce n’est pas grave.', 'Peut attendre le prochain rendez-vous : signalez-le.'],
        ['Une gouttière est perdue ou cassée', 'Aligneurs', 'Portez la gouttière précédente (ou la suivante si le cabinet vous l’a indiqué) pour que les dents ne bougent pas. Ne restez pas sans gouttière.', 'Appelez le cabinet dans les jours qui suivent.'],
        ['Une gouttière serre fort ou ne s’emboîte pas', 'Aligneurs', 'Vérifiez le numéro de la gouttière. Une pression est normale les deux premiers jours d’une nouvelle série. Ne la limez pas.', 'Appelez le cabinet si elle ne s’emboîte toujours pas après deux jours ou si elle blesse.'],
        ['Un taquet (petit relief collé sur la dent) est tombé', 'Aligneurs', 'Continuez à porter vos gouttières normalement.', 'Peut attendre le prochain rendez-vous : signalez-le.'],
        ['Le fil de contention est décollé ou cassé', 'Contention', 'Ne tirez pas dessus. Si vous avez une gouttière de contention, portez-la jour et nuit en attendant le rendez-vous.', 'Appelez le cabinet rapidement : les dents peuvent se déplacer.'],
        ['Un disjoncteur ou un appareil amovible est décollé ou cassé', 'Appareil d’enfant', 'Ne forcez pas. Conservez les morceaux. Pour un disjoncteur, n’activez plus la vis tant que le cabinet ne l’a pas vu.', 'Appelez le cabinet.'],
        ['Choc sur les dents, dent cassée ou déplacée, gonflement', 'Tous', 'Voir l’encadré « Urgence vraie » en haut de page.', 'Urgence : appelez le cabinet immédiatement, ou le 15 en dehors des horaires.'],
      ], 'Colonne « Quand appeler » : commencez par « Urgence » pour une pastille rouge, « Appelez » pour une pastille orange, sinon la pastille est verte (peut attendre). Colonne « Appareil » : Bagues, Aligneurs, Contention, Appareil d’enfant ou Tous. Les flèches changent l’ordre d’affichage.', { long: [2, 3] }),
      list_title: T('Titre de la liste', 'Que se passe-t-il ?'),
      filter_all: T('Bouton « tous les appareils »', 'Tous les appareils'),
      label_urgent: T('Libellé pastille rouge', 'Urgence'),
      label_call: T('Libellé pastille orange', 'Appelez le cabinet'),
      label_wait: T('Libellé pastille verte', 'Peut attendre'),
      col_wait: T('Intitulé « En attendant »', 'En attendant'),
      col_call: T('Intitulé « Quand appeler »', 'Quand appeler'),
      call_button: T('Bouton d’appel (le numéro est ajouté automatiquement)', 'Appeler le'),
      kit_title: T('Titre trousse', 'La trousse à garder *sur soi*'),
      kit_text: R('Contenu trousse', "<ul><li>De la cire orthodontique (remise au cabinet ou en pharmacie).</li><li>Une brosse à dents de voyage et des brossettes interdentaires.</li><li>Un petit miroir.</li><li>Le boîtier de vos gouttières, pour ne jamais les envelopper dans une serviette.</li><li>Votre antalgique habituel.</li></ul>"),
      prevention_title: T('Titre prévention', 'Éviter *les incidents*'),
      prevention_text: R('Conseils de prévention', "<ul><li>Évitez les aliments durs ou collants (caramels, chewing-gums, croûtes de pain dur) et coupez les fruits durs en petits morceaux.</li><li>Ne mordillez pas stylos ni ongles.</li><li>Portez un protège-dents pour les sports de contact.</li><li>Retirez vos gouttières pour manger et boire autre chose que de l’eau.</li></ul>"),
      cta_title: T('Titre encadré final', 'Un doute ? *Appelez-nous.*'),
      cta_text: A('Texte encadré final', 'Le secrétariat vous indique la marche à suivre et, si besoin, vous propose un rendez-vous rapidement.'),
    },
  },

  faq: {
    path: '/questions-frequentes',
    title: 'Questions fréquentes',
    nav: 'Questions fréquentes',
    seo: {
      title: 'Questions fréquentes | Orthodontiste Montmorency',
      description: "Rendez-vous, première consultation, tarifs, âge pour consulter, aligneurs : les réponses du cabinet d'orthodontie de Montmorency.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Questions fréquentes'),
      hero_title: T('Titre', 'Vos questions, *nos réponses*.'),
      hero_lead: A('Introduction', 'Les réponses validées par le cabinet. Pour une question sur votre situation personnelle, contactez-nous directement.'),
    },
  },

  contact: {
    path: '/contact',
    title: 'Accès & contact',
    nav: 'Accès & contact',
    seo: {
      title: 'Accès, horaires et contact | Orthodontiste Montmorency (95160)',
      description: "Cabinet d'orthodontie, 99 avenue Charles de Gaulle à Montmorency : horaires, accès par la rue des Sablons, téléphone et prise de rendez-vous Doctolib.",
    },
    sections: {
      hero_kicker: T('Accroche', 'Accès & contact'),
      hero_title: T('Titre', 'Venir *au cabinet*.'),
      hero_lead: A('Introduction', 'Prenez rendez-vous en ligne à toute heure, ou appelez le secrétariat aux horaires d’ouverture.'),
      image: I('Photo', 'equipe-drs-telegat-wanono', 'Les Drs Telegat et Wanono'),
    },
  },

  mentions: {
    path: '/mentions-legales',
    title: 'Mentions légales',
    seo: { title: 'Mentions légales | Cabinet d’orthodontie Wanono & Telegat', description: 'Mentions légales du site du cabinet d’orthodontie de Montmorency.' },
    sections: {
      body: R('Texte', `<h2>Éditeur du site</h2><p>Cabinet d'orthodontie des Drs Jérôme Wanono et Narcisa Telegat — 99 avenue Charles de Gaulle, 95160 Montmorency — Tél. {{telephone}}.</p><p><em>À compléter par le cabinet : forme d'exercice, numéros RPPS, inscription à l'Ordre des chirurgiens-dentistes du Val-d'Oise, directeur de la publication.</em></p><h2>Hébergement</h2><p>Render Services, Inc. — 525 Brannan Street, Suite 300, San Francisco, CA 94107, États-Unis — render.com.</p><h2>Informations médicales</h2><p>Les contenus de ce site sont informatifs et ne remplacent pas une consultation. Seul un examen clinique permet de poser un diagnostic.</p>`),
    },
  },

  confidentialite: {
    path: '/confidentialite',
    title: 'Confidentialité',
    seo: { title: 'Politique de confidentialité | Cabinet d’orthodontie de Montmorency', description: 'Données personnelles, cookies et assistant Q du site du cabinet d’orthodontie de Montmorency.' },
    sections: {
      body: R('Texte', `<h2>Cookies</h2><p>Ce site n'utilise aucun cookie. Une mesure d'audience anonyme, sans cookie ni adresse IP conservée, compte les pages vues et les clics utiles (prise de rendez-vous, appels, vidéos) ; ces compteurs agrégés sont conservés 25 mois et ne permettent pas de vous identifier. Elle est désactivée si votre navigateur envoie le signal « Do Not Track » ou « Global Privacy Control ». Les vidéos YouTube ne sont chargées que si vous cliquez dessus (mode « confidentialité renforcée »).</p><h2>Assistant Q</h2><p>L'assistant répond à partir des informations publiées par le cabinet. Vos questions sont transmises au service Groq pour générer une réponse. Pour que vous puissiez continuer la conversation en changeant de page, elle est gardée dans votre navigateur, uniquement le temps de l’onglet ouvert (effacée à sa fermeture ou avec le bouton « Nouvelle conversation »). Elles sont conservées 90 jours, sans adresse IP ni donnée d’identification, afin que le cabinet puisse améliorer les réponses ; les messages contenant des données personnelles sont bloqués et ne sont ni envoyés ni conservés. <strong>Ne saisissez aucune donnée personnelle ou de santé</strong> (nom, date de naissance, numéro de sécurité sociale, symptômes…). Pour toute question sur votre situation, contactez le cabinet.</p><h2>Prise de rendez-vous</h2><p>La prise de rendez-vous en ligne est assurée par Doctolib, selon sa propre politique de confidentialité.</p><p><em>À compléter par le cabinet : contact pour exercer vos droits (accès, rectification, effacement).</em></p>`),
    },
  },
};

const treatmentKeys = Object.keys(pages).filter((k) => pages[k].treatment);

// Champs SEO ajoutés à chaque page
for (const p of Object.values(pages)) {
  p.sections.seo_title = { type: 'text', label: 'Titre pour Google (≈ 60 caractères)', default: p.seo.title, seo: true };
  p.sections.seo_description = { type: 'textarea', label: 'Description pour Google (≈ 155 caractères)', default: p.seo.description, seo: true };
}

module.exports = { pages, treatmentKeys };
