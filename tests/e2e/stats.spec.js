'use strict';
const { test, expect } = require('@playwright/test');
const { login, stubDoctolib } = require('./helpers');

test('statistiques : visite et clic « Prendre rendez-vous » comptés sans cookie, équipe exclue', async ({ page, context, browser }) => {
  const visitorCtx = await browser.newContext({ extraHTTPHeaders: { Referer: 'https://www.google.com/' } });
  await stubDoctolib(visitorCtx);
  const visitor = await visitorCtx.newPage();
  await visitor.goto('/honoraires-tarifs-orthodontie-montmorency');
  const [popup] = await Promise.all([visitor.waitForEvent('popup'), visitor.locator('.page-head ~ * [data-rdv], .cta-band [data-rdv]').first().click()]);
  await popup.close();
  await visitor.waitForTimeout(400);
  expect(await visitorCtx.cookies()).toHaveLength(0);

  await login(page);
  // Les pages vues par l'équipe connectée ne sont pas comptées
  await page.goto('/mentions-legales');
  await page.goto('/admin/statistiques?periode=7');
  await expect(page.getByRole('heading', { name: 'Statistiques' })).toBeVisible();
  const visits = Number((await page.locator('.a-kpi').filter({ has: page.locator('.a-kpi-label', { hasText: /^Visites$/ }) }).locator('.a-kpi-val').innerText()).replace(/\D/g, ''));
  const clicks = Number((await page.locator('.a-kpi').filter({ has: page.locator('.a-kpi-label', { hasText: /^Clics « Prendre rendez-vous »$/ }) }).locator('.a-kpi-val').innerText()).replace(/\D/g, ''));
  expect(visits).toBeGreaterThanOrEqual(1);
  expect(clicks).toBeGreaterThanOrEqual(1);
  await expect(page.locator('.a-card', { hasText: 'Pages les plus vues' })).toContainText('Honoraires');
  await expect(page.locator('.a-card', { hasText: 'Pages les plus vues' })).not.toContainText('Mentions légales');
  await expect(page.locator('.a-card', { hasText: 'Où clique-t-on' })).toContainText('bandeau final');
  await visitorCtx.close();
});
