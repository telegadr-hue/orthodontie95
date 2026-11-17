'use strict';
const { expect } = require('@playwright/test');
const path = require('node:path');

const DOCTOLIB_RE = /^https:\/\/www\.doctolib\.fr\//;
const IMAGE = path.join(__dirname, '..', '..', 'seed', 'images', 'aligneurs.jpg');
const IMAGE2 = path.join(__dirname, '..', '..', 'seed', 'images', 'fauteuils.jpg');

async function login(page) {
  await page.goto('/admin/connexion');
  await page.getByLabel('E-mail').fill('admin@exemple.fr');
  await page.getByLabel('Mot de passe').fill('motdepasse-test');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  // Première connexion : choix du mot de passe personnel
  if (page.url().includes('/admin/mon-compte')) {
    await page.getByLabel('Nouveau mot de passe (10 caractères minimum)').fill('motdepasse-test');
    await page.getByLabel('Confirmer le mot de passe').fill('motdepasse-test');
    await page.getByRole('button', { name: 'Enregistrer' }).click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bonjour');
}

async function stubDoctolib(context) {
  await context.route(/doctolib\.fr/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Doctolib (simulé)</title>' }));
}

module.exports = { login, stubDoctolib, DOCTOLIB_RE, IMAGE, IMAGE2 };
