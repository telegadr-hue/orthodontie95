'use strict';
// Données préparées pendant la construction de l'image Docker (scripts/prebuild.js) :
// sur un hébergement sans disque persistant, chaque démarrage repartait de zéro et
// retraitait toutes les photos (plusieurs minutes et ~400 Mo de mémoire sur une petite instance).
// Si le dossier de données est vide, on y copie simplement la base et les images déjà prêtes.
const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');

const PREBUILT_DIR = path.join(__dirname, '..', 'prebuilt');

function restorePrebuilt() {
  const src = path.join(PREBUILT_DIR, 'cabinet.sqlite');
  if (fs.existsSync(config.dbFile) || !fs.existsSync(src)) return false;
  const t = Date.now();
  fs.mkdirSync(config.dataDir, { recursive: true });
  fs.cpSync(PREBUILT_DIR, config.dataDir, { recursive: true });
  console.log(`[démarrage] données préparées copiées en ${Date.now() - t} ms`);
  return true;
}

module.exports = { restorePrebuilt, PREBUILT_DIR };
