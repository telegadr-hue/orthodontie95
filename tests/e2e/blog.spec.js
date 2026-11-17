'use strict';
const { test, expect } = require('@playwright/test');
const { login, IMAGE } = require('./helpers');

test('créer, prévisualiser, publier puis retirer un article avec image de couverture', async ({ page, context }) => {
  await login(page);
  await page.goto('/admin/blog/nouveau');
  await page.getByLabel('Titre', { exact: true }).fill('Bien vivre ses premières semaines avec des bagues');
  await page.getByLabel('Résumé (affiché dans la liste des articles)').fill('Nos conseils pratiques pour les premiers jours.');
  await page.locator('input[name="cover__file"]').setInputFiles(IMAGE);
  await page.locator('#f-cover-alt, [id="alt-cover"]').first().fill('Gouttières transparentes');
  await page.locator('trix-editor').click();
  await page.keyboard.type('Les premiers jours, une gêne est fréquente.');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page.getByText('Brouillon enregistré')).toBeVisible();
  const slug = 'bien-vivre-ses-premieres-semaines-avec-des-bagues';

  // Brouillon : invisible pour le public
  const visitor = await context.browser().newContext();
  const pub = await visitor.newPage();
  expect((await pub.goto(`/blog/${slug}`)).status()).toBe(404);

  // Aperçu (ouvre un nouvel onglet)
  const [preview] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Aperçu ↗' }).click()]);
  await preview.waitForLoadState();
  await expect(preview.locator('.preview-banner')).toContainText('Aperçu');
  await expect(preview.getByRole('heading', { level: 1 })).toHaveText('Bien vivre ses premières semaines avec des bagues');
  await expect(preview.locator('.post-cover img')).toBeVisible();
  await preview.close();

  // Publication
  await page.getByRole('button', { name: 'Publier' }).click();
  await expect(page.getByText('Publié : la modification est en ligne.')).toBeVisible();
  expect((await pub.goto(`/blog/${slug}`)).status()).toBe(200);
  await expect(pub.locator('.post-body')).toContainText('une gêne est fréquente');
  await expect(pub.locator('.post-cover img')).toHaveAttribute('alt', 'Gouttières transparentes');
  await pub.goto('/blog');
  await expect(pub.locator('.blog-list')).toContainText('Bien vivre ses premières semaines');
  const sitemap = await (await pub.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain(`/blog/${slug}`);

  // Retrait
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Retirer du site' }).click();
  await expect(page.locator('.a-flash')).toContainText('Retiré du site');
  expect((await pub.goto(`/blog/${slug}`)).status()).toBe(404);
  await visitor.close();
});
