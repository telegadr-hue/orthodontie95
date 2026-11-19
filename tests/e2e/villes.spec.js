'use strict';
const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const { login } = require('./helpers');

test('pages par ville : brouillon, aperçu, publication, données structurées, sitemap et quiz', async ({ page, context }) => {
  const visitor = await (await context.browser().newContext()).newPage();
  const url = '/orthodontiste-enghien-les-bains';

  // Brouillon : invisible du public
  expect((await visitor.goto(url)).status()).toBe(404);

  await login(page);
  await page.goto('/admin/villes');
  await expect(page.locator('.a-list li')).toHaveCount(4);
  await page.getByRole('link', { name: /Enghien-les-Bains/ }).click();
  await expect(page.getByRole('heading', { name: 'Points à vérifier avant publication' })).toBeVisible();

  // « Mon point de vue » : ajouté par le praticien, puis publication
  await page.getByLabel('Encadré « Mon point de vue » : texte').fill('Beaucoup d’adultes d’Enghien pensent qu’il est trop tard : ce n’est presque jamais le cas.');
  await page.getByRole('button', { name: 'Publier' }).click();
  await expect(page.getByText('Publié : la modification est en ligne.')).toBeVisible();

  const res = await visitor.goto(url);
  expect(res.status()).toBe(200);
  await expect(visitor.getByRole('heading', { level: 1 })).toHaveText('Orthodontiste à Enghien-les-Bains');
  await expect(visitor.locator('.ville-pov')).toContainText('trop tard');
  await expect(visitor.locator('.ville-author')).toContainText('Dr Jérôme Wanono');
  await expect(visitor.locator('.ville-main [data-rdv]').first()).toHaveAttribute('href', /doctolib\.fr/);

  // Accessibilité WCAG 2.2 AA
  await visitor.waitForTimeout(900);
  const axe = await new AxeBuilder({ page: visitor }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);

  // Données structurées : page médicale avec auteur + FAQ
  const ld = (await visitor.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  expect(ld.some((x) => x['@type'] === 'MedicalWebPage' && x.author && x.author.name === 'Dr Jérôme Wanono')).toBe(true);
  expect(ld.some((x) => x['@type'] === 'FAQPage' && x.mainEntity.length >= 3)).toBe(true);
  expect(JSON.stringify(ld)).not.toContain('{{');

  // Quiz : calculé dans le navigateur, aucune requête envoyée
  const sent = [];
  visitor.on('request', (r) => { if (r.method() === 'POST' && !r.url().endsWith('/api/s')) sent.push(r.url()); });
  const qs = visitor.locator('.quiz-q');
  for (let i = 0; i < await qs.count(); i++) await qs.nth(i).getByText('Non', { exact: true }).click();
  await visitor.getByRole('button', { name: 'Voir le résultat' }).click();
  await expect(visitor.getByText('Pas de signe évident')).toBeVisible();
  await qs.first().getByText('Oui', { exact: true }).click();
  await visitor.getByRole('button', { name: 'Voir le résultat' }).click();
  await expect(visitor.getByText('Un bilan orthodontique serait utile')).toBeVisible();
  expect(sent).toEqual([]);

  // Pied de page et plan du site
  await expect(visitor.locator('.footer-villes')).toContainText('Enghien-les-Bains');
  const sitemap = await (await visitor.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain(url);
  expect(sitemap).not.toContain('orthodontiste-soisy-sous-montmorency');
});
