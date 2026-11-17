'use strict';
// Vérification légère au build (Render) : modules natifs chargés, fichiers présents.
const fs = require('node:fs');
require('better-sqlite3');
require('sharp');
for (const f of ['server.js', 'public/css/site.css', 'public/js/site.js', 'seed/images/bureau-consultation.jpg',
  'node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2',
  'node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2',
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'node_modules/trix/dist/trix.umd.min.js']) {
  if (!fs.existsSync(f)) { console.error(`Fichier manquant : ${f}`); process.exit(1); }
}
console.log('Build OK');
