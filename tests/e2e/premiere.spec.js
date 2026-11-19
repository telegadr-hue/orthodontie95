'use strict';
const { test, expect } = require('@playwright/test');
const { login } = require('./helpers');

test('page Préparer ma première consultation : accès, check-list, rendez-vous', async ({ page }) => {
  await page.goto('/');
  await page.locator('.primary-nav').getByRole('button', { name: 'Parcours de soins' }).click();
  await page.locator('#sub-parcours').getByRole('link', { name: 'Préparer ma première consultation' }).click();
  await expect(page).toHaveURL(/preparer-premiere-consultation-orthodontiste/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('première consultation');
  const first = page.locator('.chk input').first();
  await page.locator('.chk').first().click();
  await expect(first).toBeChecked();
  await expect(page.getByRole('button', { name: 'Imprimer ou enregistrer en PDF' })).toBeVisible();
  await expect(page.locator('.prep-fees')).toContainText('€');
  await expect(page.locator('.prep-card [data-rdv]')).toHaveAttribute('href', /doctolib/);
});

test('urgences : libellés et situations modifiables depuis l’administration (dont l’ordre)', async ({ page, context }) => {
  await login(page);
  await page.goto('/admin/pages/urgences');
  await page.getByLabel('Titre de la liste').fill('Quel est *votre souci* ?');
  await page.getByLabel('Libellé pastille verte').fill('Pas urgent');
  const cards = page.locator('[data-rows="f_situations"] [data-row]');
  await cards.nth(0).locator('textarea').first().fill('Consigne modifiée par le cabinet.');
  // La 2e situation passe en première position
  await cards.nth(1).getByRole('button', { name: 'Monter' }).click();
  await page.getByRole('button', { name: 'Publier' }).click();
  await expect(page.locator('.a-flash')).toContainText('Publié');

  const visitor = await (await context.browser().newContext()).newPage();
  await visitor.goto('/urgences-appareil-orthodontique');
  await expect(visitor.locator('#urg-list-title')).toContainText('votre souci');
  await expect(visitor.locator('.urg-legend')).toContainText('Pas urgent');
  await expect(visitor.locator('.urg-item .urg-title').first()).toHaveText('Un fil pique au fond de la bouche');
  await expect(visitor.locator('.urg-item').nth(1)).toContainText('Consigne modifiée par le cabinet.');
});
