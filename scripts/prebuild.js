'use strict';
// Construction de l'image : prépare la base et les images (variantes redimensionnées) une fois pour toutes.
// Aucun compte n'est créé ici : le compte administrateur l'est au démarrage, à partir des variables Render.
const path = require('node:path');
process.env.DATA_DIR = path.join(__dirname, '..', 'prebuilt');
process.env.SEED_SKIP_ADMIN = '1';
const { db } = require('../src/db');
const { seed } = require('../src/seed');

const t = Date.now();
seed().then(() => {
  db.pragma('wal_checkpoint(TRUNCATE)');
  db.close();
  console.log(`[prebuild] données prêtes en ${Math.round((Date.now() - t) / 1000)} s`);
}).catch((e) => { console.error(e); process.exit(1); });
