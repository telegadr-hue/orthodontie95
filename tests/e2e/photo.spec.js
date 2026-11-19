'use strict';
const { test, expect } = require('@playwright/test');
const { login, IMAGE2 } = require('./helpers');

test('remplacer la photo principale de l’accueil avec aperçu avant publication', async ({ page, context }) => {
  const visitor = await (await context.browser().newContext()).newPage();
  await visitor.goto('/');
  const before = await visitor.locator('.w-hero-media img').getAttribute('src');

  await login(page);
  await page.goto('/admin/pages/accueil');
  const field = page.locator('fieldset', { hasText: 'Photo principale' });
  await field.locator('input[type=file]').setInputFiles(IMAGE2);
  await field.getByLabel('Description de la photo (pour les malvoyants et Google)').fill('Fauteuils de soins du cabinet');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page.getByText('Brouillon enregistré')).toBeVisible();

  // Pas encore en ligne
  await visitor.goto('/');
  expect(await visitor.locator('.w-hero-media img').getAttribute('src')).toBe(before);

  // Aperçu
  await page.goto('/?apercu');
  await expect(page.locator('.preview-banner')).toBeVisible();
  const previewSrc = await page.locator('.w-hero-media img').getAttribute('src');
  expect(previewSrc).not.toBe(before);
  expect(previewSrc).toContain('fauteuils');

  // Publication
  await page.goto('/admin/pages/accueil');
  await page.getByRole('button', { name: 'Publier' }).click();
  await expect(page.getByText('Publié : la modification est en ligne.')).toBeVisible();
  await visitor.goto('/');
  await expect(visitor.locator('.w-hero-media img')).toHaveAttribute('src', previewSrc);
  await expect(visitor.locator('.w-hero-media img')).toHaveAttribute('alt', 'Fauteuils de soins du cabinet');
  const img = await visitor.request.get(previewSrc);
  expect(img.status()).toBe(200);
  // Les variantes AVIF/WebP sont générées
  expect(await visitor.locator('.w-hero-media source[type="image/avif"]').count()).toBe(1);
});
