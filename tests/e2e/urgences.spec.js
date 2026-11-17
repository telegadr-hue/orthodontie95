'use strict';
const { test, expect } = require('@playwright/test');

test('page Urgences & conseils : accès, niveaux, filtre par appareil', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-list').getByRole('link', { name: /Mon appareil est décollé/ }).click();
  await expect(page).toHaveURL(/urgences-appareil-orthodontique/);
  await expect(page.locator('.urg-alert')).toContainText('15');
  const items = page.locator('details.urg-item');
  const total = await items.count();
  expect(total).toBeGreaterThan(8);
  // L'urgence vraie est ouverte d'emblée et marquée en rouge
  await expect(page.locator('details.urg-item[open] .urg-level.lvl-urgent')).toHaveCount(1);
  // Filtre « Aligneurs » : seules les situations aligneurs et « Tous » restent visibles
  await page.getByRole('button', { name: 'Aligneurs', exact: true }).click();
  const visible = page.locator('details.urg-item:not([hidden])');
  expect(await visible.count()).toBeLessThan(total);
  for (const tag of await visible.locator('.urg-tag').allInnerTexts()) expect(['Aligneurs', 'Tous']).toContain(tag);
  await page.getByRole('button', { name: 'Tous les appareils' }).click();
  await expect(page.locator('details.urg-item:not([hidden])')).toHaveCount(total);
  // Lien présent dans le pied de page
  await expect(page.locator('.site-footer').getByRole('link', { name: 'Urgences & conseils' })).toBeVisible();
});
