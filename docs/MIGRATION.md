# Inventaire de migration

Relevé du 17 novembre 2026.

## Sources consultées

| Source | État |
|---|---|
| Maquette Wix `yziweb.wixsite.com/orthodontie95` (15 pages) | ✅ lue entièrement : textes, photos, liens, vidéos |
| Site actuel `orthodontiste95.fr` | ❌ **inaccessible** depuis l'environnement de travail : le serveur coupe la connexion (`connection reset`), probablement un filtrage des accès automatisés. Aucune page de Google n'est indexée pour `site:orthodontiste95.fr`. |

**Pour finaliser les redirections**, il faut la liste des adresses du site actuel : export *Pages* de
Google Search Console, fichier `sitemap.xml` du site actuel, ou simple liste copiée depuis le navigateur.
Elles se saisissent ensuite dans *Espace cabinet → Redirections* (aucun redéploiement nécessaire).

## Correspondance des pages (maquette Wix → nouveau site)

Les adresses de la maquette sont conservées à l'identique :

| Page | Adresse |
|---|---|
| Accueil | `/` |
| Le cabinet | `/cabinet-orthodontie-montmorency` |
| Traitements | `/traitements-orthodontie-montmorency` |
| Parcours de soins | `/parcours-de-soins-orthodontie-montmorency` |
| Traitements précoces | `/orthodontie-enfant-traitement-precoce-montmorency` |
| Disjoncteur maxillaire | `/disjoncteur-maxillaire-enfant-montmorency` |
| Extractions de prémolaires | `/extraction-premolaires-orthodontie-montmorency` |
| Invisalign & Angel | `/invisalign-aligneurs-invisibles-montmorency` |
| Orthodontie & kinésithérapie | `/orthodontie-kinesitherapie-maxillo-faciale-montmorency` |
| Bruxisme & gouttière | `/bruxisme-gouttiere-occlusale-montmorency` |
| Avant / après | `/avant-apres-orthodontie-montmorency` |
| Vidéos | `/videos-conseils-orthodontie` |
| Honoraires | `/honoraires-tarifs-orthodontie-montmorency` |
| Blog | `/blog` (articles : `/blog/<titre>` ; `/post/<titre>` de Wix redirigé en 301) |
| Contact | `/contact` |
| *Nouvelles* | `/questions-frequentes`, `/mentions-legales`, `/confidentialite` |

Redirections 301 déjà en place : `/faq`, `/index.html`, `/index.php`, `/accueil`, `/home`, `/videos`,
`/tarifs`, `/honoraires`, `/cabinet`, `/le-cabinet`, `/traitements`, `/invisalign`, `/acces`, `/plan-d-acces`.

## Liens relevés

- Doctolib (maquette) : `…/cabinet-medical/montmorency/cabinet-d-orthodontie-des-docteurs-narcissa-telegat-et-jerome-wanono/booking?profile_skipped=true`
  → **redirige aujourd'hui vers** `…/cabinet-dentaire/montmorency/cabinet-des-docteurs-narcisa-telegat-et-jerome-wanono-et-laura-benchabat/booking?profile_skipped=true` (lien utilisé, à confirmer).
  → **depuis la v13** : `…/booking/motives?specialityId=270&telehealth=false&placeId=practice-93427&source=profile` (spécialité Orthodontiste déjà choisie : le patient arrive sur le choix du motif, enfant / adulte…).
- YouTube : `https://www.youtube.com/@jeromew9038`. Sept vidéos d'orthodontie reprises, chacune placée sur la page où elle répond à une question (les trois vidéos audio « Air Tight / Zanden / JBL » de la chaîne ne sont pas reprises).
- Google Maps : 48.977373, 2.313908. E-mail : orthoradio1@gmail.com. Téléphone : 01 34 12 53 47.
- Le bouton « Obtenir mon devis personnalisé » de la page Honoraires pointait par erreur vers YouTube : remplacé par le rendez-vous Doctolib.
- Le formulaire de contact Wix n'est pas repris (il collectait des données sans traitement sécurisé) : téléphone, e-mail et Doctolib à la place.

## Photos

Reprises de la maquette (originaux Wix, réorientés et optimisés) : portraits des Drs Wanono et Telegat,
photo des deux praticiens, bureau de consultation, salles d'attente, salles de soins, fauteuils,
radiographie, scanner, soins en cours, 4 cas avant/après.

**À remplacer par des originaux (trop petits ou flous)** :

| Photo | Où elle apparaît | Taille actuelle |
|---|---|---|
| Logo « Orthodontie Montmorency » | en-tête de la maquette | 176 × 156 px, inutilisable : **fichier vectoriel (SVG, PDF, AI) demandé**. Un monogramme provisoire est utilisé. |
| Scanner MEDIT en action (2 photos) | Accueil maquette « Scanner 3D iTero et Medit » ; galerie « Notre plateau technique » | 640 × 480 px |
| Aligneurs transparents | Accueil maquette « Invisalign & Angel Aligner » ; pages Invisalign et Bruxisme | 640 × 480 px |
| Avant/après cas 1 et cas 4 | Page Avant / Après | ≈ 880 × 410 px |

**Non reprises** (banque d'images ou visuels générés, pas des photos du cabinet) : `bagues2.jpg`,
`bagues-adulte.jpeg`, `invisalign.jpg`, `bruxisme-sommeil.png`, `bagues-ado.jpg`,
`téléchargement (12/13/26).jpeg`, `images.jpeg`, la photo « Vitaly Gariev », le visuel « Bureau de dentiste »,
et la photo de l'article Wix d'exemple.

## Décisions du cabinet (17 novembre 2026)

- **Horaires confirmés** : lundi 11h–18h30 ; mardi 10h–19h30 ; mercredi 9h–13h30 / 14h30–19h30 ; jeudi fermé ; vendredi 10h–19h30 ; samedi et dimanche fermés.
- **Lien Doctolib confirmé** (fiche « …Telegat et Wanono et Laura Benchabat »).
- **Mentions officielles reprises** : Invisalign® Diamond Provider, 4,9/5 avis vérifiés, + de 10 000 sourires accompagnés depuis 2004, avis patients de la maquette.
- **Avant/après** : les 4 cas sont publiés (accords patients confirmés).
- **Code d'entrée 2018** : décision reportée, masqué pour le moment.

## Contenus à relire par le cabinet

Tous les contenus sont en ligne ; ils figurent dans la liste à cocher du tableau de bord.

- Honoraires et texte sur les remboursements.
- Les 20 réponses de la FAQ (cocher « réponse officielle » pour les citations mot pour mot).
- Orthodontie linguale : confirmer qu'elle est proposée.
- Orthographe « Narcisa » (Doctolib) / « Narcissa » (ancien lien), biographies et diplômes.
- Mentions légales : RPPS, inscription à l'Ordre, directeur de la publication.
- Article de blog d'exemple (« Faut-il consulter un orthodontiste dès 7 ans ? »).
