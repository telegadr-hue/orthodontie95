# Audit vitesse et accessibilité — 17 novembre 2026

## Méthode

- **Lighthouse 12** (Google) sur 6 pages représentatives, profil mobile (téléphone milieu de gamme, réseau 4G lente simulée)
  et profil ordinateur, serveur en mode production, indexation activée (comme après la mise en ligne).
- **axe-core** (Deque) sur 17 pages, à 1366 px et 390 px de large, règles WCAG 2.2 niveau AA.
  Ce contrôle fait désormais partie des tests automatiques (`npm test`).

## Résultats (après corrections)

| Page | Mobile perf. | Access. | Bonnes pratiques | SEO | Affichage principal (LCP) mobile / ordinateur |
|---|---|---|---|---|---|
| Accueil | 98 | 100 | 100 | 100 | 2,2 s / 0,5 s |
| Invisalign & Angel | 99 | 100 | 100 | 100 | 1,8 s / 0,4 s |
| Parcours de soins | 100 | 100 | 100 | 100 | 1,8 s / 0,4 s |
| Accès & contact | 99 | 100 | 100 | 100 | 1,9 s / 0,4 s |
| Urgences & conseils | 99 | 100 | 100 | 100 | 1,8 s / 0,4 s |
| Article de blog | 99 | 100 | 100 | 100 | 2,0 s / 0,5 s |

Profil ordinateur : 100 partout. Stabilité de la mise en page (CLS) : 0 à 0,004 (seuil « bon » : 0,1).
axe : aucune violation WCAG 2.2 AA sur les 17 pages, aux deux tailles d'écran.

Pendant la phase de validation, le score SEO affiché est plus bas : c'est voulu (indexation désactivée).

## Corrections apportées

- Contraste insuffisant des intitulés du pied de page (4,45:1 → plus de 4,5:1).
- Nom accessible du logo et du bouton « Une question ? » : il contient désormais le texte visible
  (lecteurs d'écran et commande vocale).
- Page Parcours : lien placé dans une liste de définitions (HTML invalide) déplacé hors de la liste.
- Typographie française : espaces insécables avant « : ; ? ! » dans les titres.

## Ce qui explique ces résultats

- Pages produites sur le serveur, très peu de JavaScript (≈ 10 Ko), aucun script tiers.
- Photos en AVIF / WebP aux bonnes dimensions, chargement différé hors écran, cadrage préservé.
- Polices hébergées sur le site (pas d'appel à Google Fonts), préchargées.
- Vidéos YouTube chargées seulement au clic, aucun cookie.

## À refaire après la mise en ligne

Sur https://orthodontiste95.fr, relancer PageSpeed Insights (pagespeed.web.dev) sur l'accueil et une page traitement :
les mesures réelles dépendent aussi de la région du serveur Render (choisir Francfort, la plus proche).
