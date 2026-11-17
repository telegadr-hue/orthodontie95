# Cabinet d'orthodontie Wanono & Telegat — site web

Site du cabinet d'orthodontie de Montmorency, avec espace d'administration intégré et assistant « Q » (Groq).

- **Pile** : Node.js 22, Express, SQLite (`better-sqlite3`), `sharp` pour les images (AVIF/WebP/JPEG responsive).
- **CMS intégré** : comptes par personne, brouillon → aperçu → publication pour les pages, le blog, la FAQ et les cas avant/après ; coordonnées sur un seul écran.
- **Stockage persistant** : `DATA_DIR` (base + photos), monté sur un disque Render.
- **Bulle Q** : réponses à partir de la FAQ publiée, réponses officielles mot pour mot, filtre des données personnelles, limites d'usage, mode de secours (FAQ + coordonnées).

## Démarrer en local

```bash
npm ci
cp .env.example .env   # facultatif
npm run dev
```

Site : http://localhost:3000 — administration : http://localhost:3000/admin
(compte local créé au premier démarrage : `admin@exemple.fr` / `motdepasse-local`).

## Tests

```bash
npm test
```

Tests Playwright : menu mobile, parcours Doctolib, publication d'un article, remplacement d'une photo,
correction de la FAQ reprise par la bulle (avec un faux service Groq), indexation et redirections.

## Personnaliser l'apparence

Couleurs, polices et espacements : variables en tête de `public/css/site.css` (`:root`).

## Documentation

- `docs/RENDER.md` : réglages Render à copier, mise en ligne du domaine.
- `docs/GUIDE-EQUIPE.md` : guide de l'espace cabinet.
- `docs/MIGRATION.md` : inventaire des contenus, photos et liens ; points à valider.

## Arborescence

```
server.js              point d'entrée
src/content.js         textes modifiables par page (valeurs reprises de la maquette)
src/seed.js            import initial : coordonnées, photos, FAQ, vidéos, avant/après
src/chat/              assistant Q (Groq)
src/routes/            pages publiques et administration
src/views/             gabarits HTML
public/                CSS, JS, favicon
seed/images/           photos du cabinet issues de la maquette
tests/                 tests de bout en bout
```
