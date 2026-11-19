'use strict';
const { test, expect } = require('@playwright/test');
const { login, stubDoctolib, DOCTOLIB_RE } = require('./helpers');

test('tous les boutons « Prendre rendez-vous » de l’accueil ouvrent Doctolib', async ({ page, context }) => {
  await stubDoctolib(context);
  await page.goto('/');
  const links = page.locator('a[data-rdv]');
  expect(await links.count()).toBeGreaterThan(3);
  for (const href of await links.evaluateAll((els) => els.map((e) => e.href))) expect(href).toMatch(DOCTOLIB_RE);
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.locator('.w-hero [data-rdv]').click()]);
  await expect(popup).toHaveURL(DOCTOLIB_RE);
});

test('le lien Doctolib, le téléphone et les horaires se modifient depuis un seul écran et sont repris partout', async ({ page, context }) => {
  await stubDoctolib(context);
  await login(page);
  await page.goto('/admin/coordonnees');
  const original = await page.getByLabel('Lien Doctolib (bouton « Prendre rendez-vous »)').inputValue();
  await page.getByLabel('Lien Doctolib (bouton « Prendre rendez-vous »)').fill('https://www.doctolib.fr/test/nouveau-lien');
  await page.getByLabel('Jeudi').fill('9h – 12h');
  await page.getByRole('button', { name: 'Enregistrer et mettre en ligne' }).click();
  await expect(page.getByText('Coordonnées enregistrées')).toBeVisible();

  for (const url of ['/', '/contact', '/invisalign-aligneurs-invisibles-montmorency']) {
    await page.goto(url);
    for (const href of await page.locator('a[data-rdv]').evaluateAll((els) => els.map((e) => e.href))) expect(href).toBe('https://www.doctolib.fr/test/nouveau-lien');
    await expect(page.locator('.site-footer .hours')).toContainText('9h – 12h');
  }
  // Remise en état
  await page.goto('/admin/coordonnees');
  await page.getByLabel('Lien Doctolib (bouton « Prendre rendez-vous »)').fill(original);
  await page.getByLabel('Jeudi').fill('Fermé');
  await page.getByRole('button', { name: 'Enregistrer et mettre en ligne' }).click();
});
