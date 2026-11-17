# Déploiement sur Render (Web Service)

Technologie : **Node.js 22**, Express, base SQLite et photos stockées sur un **disque persistant Render**.
Contenus, comptes et photos sont conservés lors des redéploiements.

## 1. Créer le Web Service

| Réglage | Valeur |
|---|---|
| Source | dépôt GitHub `telegadr-hue/orthodontie95` |
| Branch | `claude/fervent-fermi-7wte9a` pour la validation (ou `main` une fois fusionnée) |
| Language / Runtime | `Node` |
| Root Directory | *(vide)* |
| Build Command | `npm ci && npm run build` |
| Start Command | `npm start` |
| Instance Type | **Starter** au minimum : le disque persistant n'existe pas sur l'offre gratuite |
| Health Check Path | `/healthz` |
| Auto-Deploy | On Commit |

### Variante : service créé en mode Docker

Si le service a été créé avec **Language = Docker**, Render utilise le `Dockerfile` du dépôt :

| Réglage | Valeur |
|---|---|
| Language | `Docker` |
| Dockerfile Path | `./Dockerfile` |
| Docker Build Context Directory | `.` |
| Docker Command | *(vide : le Dockerfile lance `node server.js`)* |
| Health Check Path | `/healthz` |

Le disque et les variables d'environnement sont les mêmes (`NODE_ENV`, `NODE_VERSION` et `DATA_DIR` sont
déjà définis dans l'image, les renseigner aussi dans Render est sans effet gênant).

## 2. Ajouter le disque persistant (onglet *Disks*)

| Réglage | Valeur |
|---|---|
| Name | `donnees-cabinet` |
| Mount Path | `/var/data` |
| Size | `1 GB` (largement suffisant pour plusieurs centaines de photos) |

Render fait une sauvegarde automatique quotidienne du disque.

## 3. Variables d'environnement (onglet *Environment*)

| Nom | Valeur | Remarque |
|---|---|---|
| `NODE_ENV` | `production` | |
| `NODE_VERSION` | `22` | |
| `DATA_DIR` | `/var/data` | doit être le point de montage du disque |
| `SITE_URL` | `https://<votre-service>.onrender.com` | puis `https://orthodontiste95.fr` après validation |
| `SITE_INDEXING` | `false` | passer à `true` uniquement après validation du cabinet |
| `CANONICAL_HOST` | *(vide)* | puis `orthodontiste95.fr` au raccordement du domaine |
| `SESSION_SECRET` | bouton **Generate** de Render | secret |
| `ADMIN_EMAIL` | e-mail du premier administrateur | utilisé au premier démarrage seulement |
| `ADMIN_INITIAL_PASSWORD` | mot de passe provisoire | secret ; il est demandé de le changer à la première connexion |
| `GROQ_API_KEY` | clé de console.groq.com | **secret, reste côté serveur** |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | modifiable sans toucher au code |
| `GROQ_FALLBACK_MODEL` | `openai/gpt-oss-20b` | utilisé si le premier modèle est saturé |
| `CHAT_DAILY_LIMIT` | `600` | réponses générées par jour, tout le site |
| `CHAT_PER_MINUTE_LIMIT` | `20` | sous la limite Groq de 30 requêtes/minute |
| `CHAT_PER_IP_HOURLY` | `30` | messages par visiteur et par heure (une conversation compte plusieurs messages) |

Vérifiez dans la console Groq (*Settings → Limits*) les quotas de votre compte et les noms de modèles
disponibles : les deux noms ci-dessus se changent dans Render, sans redéployer le code.
Si un modèle est retiré par Groq (erreur 404), le serveur interroge la liste des modèles disponibles
pour la clé et en choisit un automatiquement (le nom retenu apparaît dans les journaux Render).
Au-delà des limites, ou si Groq ne répond pas, la bulle affiche la FAQ et les coordonnées du cabinet.
Les réponses officielles (cochées « mot pour mot » dans la FAQ) sont données sans appel à Groq.

## 4. Premier démarrage

Au premier lancement, le serveur importe les textes et les photos de la maquette et génère les
versions optimisées des images (environ 1 minute). Connexion : `https://<service>.onrender.com/admin`.

## 5. Validation, puis mise en ligne sur orthodontiste95.fr

Pendant la validation, le site envoie `noindex` (balise, en-tête `X-Robots-Tag` et `robots.txt`).

Après validation du cabinet :

1. Render → *Settings → Custom Domains* : ajouter `orthodontiste95.fr` et `www.orthodontiste95.fr`, puis créer chez le registraire les enregistrements DNS indiqués par Render.
2. Variables : `SITE_URL=https://orthodontiste95.fr`, `CANONICAL_HOST=orthodontiste95.fr`, `SITE_INDEXING=true`.
3. Espace cabinet → *Redirections* : saisir les anciennes adresses du site actuel (voir `docs/MIGRATION.md`).
4. Vérifications :
   - `curl -I https://www.orthodontiste95.fr/` → `301` vers `https://orthodontiste95.fr/`
   - chaque ancienne adresse → `301` vers la bonne page (le compteur « Visites » des redirections augmente)
   - `https://orthodontiste95.fr/robots.txt` contient `Sitemap:` et plus de `Disallow: /`
   - Google Search Console : ajouter le domaine, envoyer `https://orthodontiste95.fr/sitemap.xml`, inspecter l'accueil.
